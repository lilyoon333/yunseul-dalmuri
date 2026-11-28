// 소리 상자: 소리 장치(AudioContext)를 사용자가 처음 누를 때 만들고, 고른 쉼 소리·종소리를 켜고 끈다.
// 소리는 사용자가 직접 눌러야만 난다(spec R6). 폰이 소리를 허용하려면 "누른 순간"에 장치를 깨워야 해서 prime()을 따로 둔다.
import { createSynth } from './synth.js';
import { toggleSound } from '../sound-plan.js';

export function createSoundBox({ AudioContextImpl = globalThis.AudioContext ?? globalThis.webkitAudioContext } = {}) {
  let ctx = null;
  let synth = null;
  let selected = null;
  let turnedOn = false; // 이번 방문에 사용자가 쉼 소리를 한 번이라도 켰는지(끝 종소리의 허락으로 쓴다)

  // 누른 순간에 부른다: 장치를 만들거나 깨운다. 소리를 못 내는 환경이면 false.
  function prime() {
    if (!AudioContextImpl) return false;
    try {
      if (!ctx) {
        ctx = new AudioContextImpl();
        synth = createSynth(ctx);
      }
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    } catch {
      return false; // 소리가 안 나도 쉼은 계속된다
    }
  }

  return {
    selected: () => selected,
    // 소리 고르기(같은 걸 또 누르면 끔). 바뀐 선택을 돌려준다.
    choose(id) {
      const next = toggleSound(selected, id);
      if (next && !prime()) return selected;
      selected = next;
      if (selected) {
        synth.start(selected);
        turnedOn = true;
      } else {
        synth?.stop();
      }
      return selected;
    },
    stop() {
      selected = null;
      synth?.stop();
    },
    // 풍경을 눌렀을 때의 맑은 한 번(spec R24)
    tap() {
      if (prime()) synth.shot('tap');
    },
    // 쉼이 끝났을 때의 종소리 한 번. 사용자가 이번에 소리를 켰을 때만 난다(룸메이트가 깜짝 놀라지 않게).
    endBell() {
      if (turnedOn && prime()) synth.shot('end');
    },
    prime,
    dispose() {
      synth?.stop();
      ctx?.close?.().catch(() => {});
      ctx = null;
      synth = null;
    },
  };
}
