// 키보드 입력: 방향키·WASD(걷기), Shift(뛰기), Space(점프)를 기억한다. 계산은 keyboard-move.js·jump.js가 한다.
import { axisFromKeys, isMoveKey, isRunKey, isJumpKey } from '../keyboard-move.js';

const TEXT_FIELDS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

export function createKeyboard(target = window) {
  const pressed = new Set();
  let runHeld = false;
  let jumpQueued = false;

  function ignored(event) {
    return event.ctrlKey || event.metaKey || event.altKey || TEXT_FIELDS.has(event.target?.tagName);
  }

  function onKeyDown(event) {
    if (ignored(event)) return;
    if (isRunKey(event.code)) {
      runHeld = true;
    } else if (isJumpKey(event.code)) {
      // 버튼에 초점이 있을 때의 Space는 그 버튼을 누르는 것이라 건드리지 않는다
      if (event.target?.tagName === 'BUTTON') return;
      if (!event.repeat) jumpQueued = true; // 키를 꾹 눌러도 한 번만
      event.preventDefault(); // Space로 화면이 밀려 내려가지 않게
    } else if (isMoveKey(event.code)) {
      pressed.add(event.code);
      event.preventDefault(); // 방향키로 화면이 밀려 움직이지 않게
    }
  }
  function onKeyUp(event) {
    pressed.delete(event.code);
    if (isRunKey(event.code)) runHeld = false;
  }
  // 다른 창으로 갔다 오면 눌린 키를 잊는다(키를 뗀 신호를 못 받을 수 있어서)
  const clear = () => { pressed.clear(); runHeld = false; jumpQueued = false; };

  target.addEventListener('keydown', onKeyDown);
  target.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', clear);

  return {
    axis: () => axisFromKeys(pressed),
    isRunning: () => runHeld,
    // 점프 키가 눌렸었다면 true를 한 번만 돌려준다
    takeJump() {
      const wanted = jumpQueued;
      jumpQueued = false;
      return wanted;
    },
    dispose() {
      target.removeEventListener('keydown', onKeyDown);
      target.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clear);
    },
  };
}
