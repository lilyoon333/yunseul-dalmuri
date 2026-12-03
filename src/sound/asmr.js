// 밤 ASMR: 실제로 녹음한 모닥불 소리(타닥타닥 + 밤 공기)를 그대로 틀어 준다.
// 음원 assets/audio/campfire-night.mp3 은 42초짜리 이어지는 루프로 미리 다듬어 두었다.
//   · 모닥불: Freesound "Campfire 01" by HECKFRICKER (CC0 / public domain)
//   · 밤 귀뚜라미: Wikimedia Commons "Audio Hörbild Grillenzirpen – nachts um 3 im Föhrenwald Mödling" (CC BY-SA 4.0)
// 사용자가 🎧 ASMR 버튼을 누른 순간에만 트고(폰의 자동재생 제한), 끌 때는 서서히 줄인 뒤 멈춘다.
const SOURCE = new URL('../../assets/audio/campfire-night.mp3', import.meta.url).href;
const LEVEL = 0.3;         // 켜졌을 때의 볼륨(0~1) — 마을을 덮지 않게 잔잔하게
const FADE_IN = 2.4;       // 초
const FADE_OUT = 1.2;      // 초

export function createAsmr({ onStateChange } = {}) {
  let audio = null;        // <audio> 하나만 만들어 계속 쓴다
  let ctx = null;          // 볼륨을 부드럽게 조절하는 Web Audio(아이폰은 요소 볼륨을 못 바꾼다)
  let gain = null;
  let on = false;
  let fadeTimer = null;
  let stopTimer = null;

  function ensureAudio() {
    if (audio) return audio;
    if (typeof Audio === 'undefined') return null;
    const element = new Audio();
    element.src = SOURCE;
    element.loop = true;
    element.preload = 'none';       // 누르기 전에는 받지 않는다
    element.volume = 1;
    element.setAttribute('playsinline', '');
    audio = element;
    return audio;
  }

  // 아이폰 사파리는 audio.volume 을 무시하므로 Web Audio 게인으로 볼륨을 조절한다.
  // 안 되는 환경에서는 요소의 volume 으로 대신한다.
  function ensureGain() {
    if (gain) return gain;
    const AudioContextImpl = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!AudioContextImpl) return null;
    try {
      if (!ctx) {
        ctx = new AudioContextImpl();
        const source = ctx.createMediaElementSource(audio);
        gain = ctx.createGain();
        gain.gain.value = 0;
        source.connect(gain).connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return gain;
    } catch {
      ctx = null;
      gain = null;
      return null; // 게인을 못 만들면 요소 볼륨으로 넘어간다
    }
  }

  function clearFades() {
    if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; }
    if (stopTimer) { clearTimeout(stopTimer); stopTimer = null; }
  }

  function currentLevel() {
    if (gain) return gain.gain.value;
    return audio ? audio.volume : 0;
  }

  function setLevel(value) {
    if (gain) gain.gain.value = value;
    else if (audio) audio.volume = value;
  }

  // 목표 볼륨까지 초 단위로 부드럽게 오르내린다(Web Audio 가 있으면 자동 램프).
  function ramp(to, seconds) {
    clearFades();
    const node = gain;
    if (node) {
      const now = ctx.currentTime;
      node.gain.cancelScheduledValues(now);
      node.gain.setValueAtTime(node.gain.value, now);
      node.gain.linearRampToValueAtTime(to, now + seconds);
      return;
    }
    if (!audio) return;
    const from = audio.volume;
    const steps = Math.max(1, Math.round(seconds * 20));
    let step = 0;
    fadeTimer = setInterval(() => {
      step += 1;
      audio.volume = Math.min(1, Math.max(0, from + (to - from) * (step / steps)));
      if (step >= steps) clearFades();
    }, 50);
  }

  function fail() {
    on = false;
    onStateChange?.(false);
  }

  function start() {
    if (on) return true;
    const element = ensureAudio();
    if (!element) return false;
    ensureGain();
    clearFades();
    setLevel(0); // 0에서 시작해 아래에서 서서히 올린다
    on = true;
    const playing = element.play();
    if (playing && typeof playing.catch === 'function') {
      playing.catch(() => { // 자동재생이 막히면 조용히 원래대로 돌린다
        on = false;
        onStateChange?.(false);
      });
    }
    ramp(LEVEL, FADE_IN);
    return true;
  }

  function stop() {
    if (!on) return;
    on = false;
    ramp(0, FADE_OUT);
    stopTimer = setTimeout(() => {
      stopTimer = null;
      audio?.pause();
    }, Math.round(FADE_OUT * 1000) + 60);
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
      clearFades();
      on = false;
      if (audio) {
        try { audio.pause(); } catch { /* 이미 멈춘 소리 */ }
        audio.removeAttribute('src');
        try { audio.load(); } catch { /* 무시 */ }
        audio = null;
      }
      if (ctx) {
        const closing = ctx;
        setTimeout(() => closing.close?.().catch(() => {}), 100);
        ctx = null;
      }
      gain = null;
    },
  };
}
