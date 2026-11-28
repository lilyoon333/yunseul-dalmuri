// 소리 합성(Web Audio): 파일 없이 코드로 빗소리·파도 소리·윈드차임·풍경·종소리를 만든다.
// ctx는 AudioContext(또는 시험용 OfflineAudioContext). 쉼 소리는 작게(LEVEL) 시작해서 천천히 커지고 천천히 사라진다.
import { makeChimeNotes } from '../sound-plan.js';

const LEVEL = 0.35;     // 쉼 소리 크기(0~1). 이어폰 없이도 방해가 되지 않게 작게
const FADE_IN = 1.5;
const FADE_OUT = 0.8;
const PUMP_EVERY_MS = 2000; // 윈드차임 음을 앞으로 이만큼씩 미리 예약한다
const PUMP_AHEAD = 6;
const BELL_PARTIALS = [{ ratio: 1, level: 1 }, { ratio: 2.76, level: 0.35 }, { ratio: 5.4, level: 0.12 }]; // 금속 종처럼 정수배가 아닌 울림
const WINDBELL = [1046.5, 1318.5]; // 풍경: 윈드차임보다 한 옥타브 높고 성긴 두 음

export function createSynth(ctx, random = Math.random) {
  const ambient = ctx.createGain();
  ambient.gain.value = 0;
  ambient.connect(ctx.destination);
  const shots = ctx.createGain();
  shots.gain.value = 0.5;
  shots.connect(ctx.destination);
  let current = null; // { nodes, timer }

  function noiseSource(brown) {
    const length = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = random() * 2 - 1;
      last = brown ? (last + 0.02 * white) / 1.02 : white;
      data[i] = brown ? last * 3.5 : white;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    return source;
  }

  function filter(type, frequency) {
    const node = ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    return node;
  }

  // 종 한 번: 여러 소리가 겹쳐 울리고 서서히 사라진다.
  function strike(output, { freq, time, strength, decay }) {
    BELL_PARTIALS.forEach(({ ratio, level }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq * ratio;
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(strength * level * 0.5, time + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + decay / (1 + ratio * 0.3));
      osc.connect(gain).connect(output);
      osc.start(time);
      osc.stop(time + decay + 0.1);
    });
  }

  function rain(nodes) {
    const source = noiseSource(false);
    const gain = ctx.createGain();
    gain.gain.value = 0.3;
    source.connect(filter('highpass', 900)).connect(filter('lowpass', 9000)).connect(gain).connect(ambient);
    source.start();
    nodes.push(source);
  }

  function waves(nodes) {
    const source = noiseSource(true);
    const swell = ctx.createGain();
    swell.gain.value = 0.35;
    const lfo = ctx.createOscillator(); // 파도가 밀려왔다 빠지는 느린 오르내림(약 8초에 한 번)
    const depth = ctx.createGain();
    lfo.frequency.value = 0.12;
    depth.gain.value = 0.3;
    lfo.connect(depth).connect(swell.gain);
    source.connect(filter('lowpass', 700)).connect(swell).connect(ambient);
    source.start();
    lfo.start();
    nodes.push(source, lfo);
  }

  // 윈드차임·풍경: 몇 초 앞까지 음을 미리 예약해 두고, 시간이 가면 이어서 예약한다.
  function bells(id, nodes, until) {
    let scheduledTo = ctx.currentTime;
    const schedule = (to) => {
      makeChimeNotes(random, scheduledTo, to).forEach((note, index) => {
        const windbell = id === 'bell';
        strike(ambient, windbell
          ? { freq: WINDBELL[index % 2], time: note.time, strength: note.strength * 0.7, decay: 3.2 }
          : { freq: note.freq, time: note.time, strength: note.strength, decay: 2.2 });
      });
      scheduledTo = to;
    };
    if (until !== undefined) { // 시험용: 정해진 길이만큼 한 번에 예약
      schedule(until);
      return null;
    }
    schedule(ctx.currentTime + PUMP_AHEAD);
    return setInterval(() => schedule(ctx.currentTime + PUMP_AHEAD), PUMP_EVERY_MS);
  }

  function fadeTo(value, seconds) {
    const now = ctx.currentTime;
    ambient.gain.cancelScheduledValues(now);
    ambient.gain.setValueAtTime(ambient.gain.value, now);
    ambient.gain.linearRampToValueAtTime(value, now + seconds);
  }

  function stop() {
    if (!current) return;
    const { nodes, timer } = current;
    current = null;
    clearInterval(timer);
    fadeTo(0, FADE_OUT);
    setTimeout(() => nodes.forEach((node) => { try { node.stop(); } catch { /* 이미 멈춘 소리 */ } }), FADE_OUT * 1000 + 100);
  }

  // id: 'rain' | 'waves' | 'chime' | 'bell'. until은 시험용(초): 주면 그 길이만큼 한 번에 예약한다.
  function start(id, { until } = {}) {
    stop();
    const nodes = [];
    let timer = null;
    if (id === 'rain') rain(nodes);
    else if (id === 'waves') waves(nodes);
    else timer = bells(id, nodes, until);
    current = { nodes, timer };
    fadeTo(LEVEL, until === undefined ? FADE_IN : 0.01);
  }

  // 한 번만 나는 소리: 'end'(쉼이 끝났을 때의 낮은 종), 'tap'(풍경을 눌렀을 때의 맑은 한 번)
  function shot(kind) {
    const now = ctx.currentTime + 0.02;
    strike(shots, kind === 'end'
      ? { freq: 392, time: now, strength: 0.9, decay: 5 }
      : { freq: 1318.5, time: now, strength: 0.7, decay: 2.6 });
  }

  return { start, stop, shot, isOn: () => Boolean(current) };
}
