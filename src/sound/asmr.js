// 밤 ASMR: 모닥불 타닥타닥 + 잔잔한 밤바람 + 멀리서 우는 귀뚜라미를 Web Audio로 직접 만든다(오디오 파일 없음).
// 사용자가 버튼을 누른 순간에만 소리가 나고(폰의 자동재생 제한), 끄면 서서히 사라진 뒤 장치를 정리한다.
const LEVEL = 0.42;

export function createAsmr({ AudioContextImpl = globalThis.AudioContext ?? globalThis.webkitAudioContext, random = Math.random } = {}) {
  let ctx = null;
  let master = null;
  let nodes = [];       // 계속 울리는 소리(바람·불 저음)
  let timers = [];      // 타닥·귀뚜라미 예약
  let on = false;
  let noiseBuffer = null;
  let crackleBuffer = null;

  function ensure() {
    if (!AudioContextImpl) return false;
    try {
      if (!ctx) {
        ctx = new AudioContextImpl();
        master = ctx.createGain();
        master.gain.value = 0;
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    } catch {
      return false; // 소리를 못 내도 마을은 그대로 쓸 수 있다
    }
  }

  // 3초짜리 갈색 잡음(바람·불의 저음)과, 짧게 터지는 소리(타닥)를 한 번만 만든다.
  function makeNoise() {
    const length = Math.floor(ctx.sampleRate * 3);
    const brown = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = brown.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    noiseBuffer = brown;

    const short = Math.floor(ctx.sampleRate * 0.12);
    const crackle = ctx.createBuffer(1, short, ctx.sampleRate);
    const crackData = crackle.getChannelData(0);
    for (let i = 0; i < short; i += 1) {
      const t = i / short;
      crackData[i] = (random() * 2 - 1) * Math.pow(1 - t, 2.5);
    }
    crackleBuffer = crackle;
  }

  function loopNoise(filterType, frequency, gainValue) {
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = frequency;
    const gain = ctx.createGain();
    gain.gain.value = gainValue;
    source.connect(filter).connect(gain).connect(master);
    source.start();
    nodes.push(source);
    return gain;
  }

  // 바람이 아주 느리게 부풀었다 잦아들게 하는 오르내림
  function wind() {
    const gain = loopNoise('lowpass', 380, 0.16);
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = 0.05;
    depth.gain.value = 0.1;
    lfo.connect(depth).connect(gain.gain);
    lfo.start();
    nodes.push(lfo);
  }

  // 모닥불: 낮게 깔리는 불소리 + 불규칙하게 터지는 타닥타닥
  function fire() {
    loopNoise('lowpass', 520, 0.3);
    const crackle = () => {
      if (!on || !ctx) return;
      const now = ctx.currentTime;
      const source = ctx.createBufferSource();
      source.buffer = crackleBuffer;
      source.playbackRate.value = 0.7 + random() * 1.1;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 1200 + random() * 2400;
      band.Q.value = 1.4;
      const gain = ctx.createGain();
      gain.gain.value = 0.05 + random() * 0.16;
      source.connect(band).connect(gain).connect(master);
      source.start(now);
      // 타닥 소리는 가끔 여러 번 잇달아 난다(불티가 튀는 느낌)
      if (random() < 0.35) {
        const second = ctx.createBufferSource();
        second.buffer = crackleBuffer;
        second.playbackRate.value = 0.9 + random();
        const gain2 = ctx.createGain();
        gain2.gain.value = 0.04 + random() * 0.1;
        second.connect(band).connect(gain2).connect(master);
        second.start(now + 0.05 + random() * 0.08);
      }
    };
    timers.push(setInterval(crackle, 180));
  }

  // 멀리서 우는 귀뚜라미: 짧은 고음을 네댓 번 이어 울린다
  function cricket() {
    const now = ctx.currentTime + 0.05;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (pan) {
      pan.pan.value = (random() - 0.5) * 1.4;
      pan.connect(master);
    }
    const pulses = 3 + Math.floor(random() * 3);
    for (let i = 0; i < pulses; i += 1) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 3900 + random() * 900;
      const at = now + i * 0.055;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(0.012 + random() * 0.008, at + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.045);
      osc.connect(gain).connect(pan ?? master);
      osc.start(at);
      osc.stop(at + 0.06);
    }
  }

  function start() {
    if (!ensure()) return false;
    if (on) return true;
    if (!noiseBuffer) makeNoise();
    on = true;
    wind();
    fire();
    timers.push(setInterval(() => { if (random() < 0.75) cricket(); }, 1500));
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(LEVEL, now + 2); // 갑자기 크게 나지 않게
    return true;
  }

  function stop() {
    if (!on) return;
    on = false;
    timers.forEach(clearInterval);
    timers = [];
    try {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(0, now + 0.8);
    } catch { /* 이미 닫힌 소리 장치 */ }
    const stopping = nodes;
    nodes = [];
    setTimeout(() => stopping.forEach((node) => { try { node.stop(); } catch { /* 이미 멈춘 소리 */ } }), 900);
  }

  return {
    // 원하는 상태를 안 주면 반대로 바꾼다. 실제로 소리가 켜졌는지 돌려준다.
    toggle(want) {
      const next = want === undefined ? !on : Boolean(want);
      if (next) return start();
      stop();
      return false;
    },
    isOn: () => on,
    dispose() {
      stop();
      if (ctx) {
        const closing = ctx;
        setTimeout(() => closing.close?.().catch(() => {}), 1000);
      }
      ctx = null;
      master = null;
    },
  };
}
