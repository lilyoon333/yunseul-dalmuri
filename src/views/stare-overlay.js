// 불멍: 모닥불만 조용히 바라보는 동안 화면 위에 얹는 얇은 안내. 화면 어디를 눌러도, "그만 보기"를 눌러도 돌아간다.
import { el } from '../dom.js';

export function renderStareOverlay({ onExit }) {
  let done = false;
  function leave() {
    if (done) return; // 두 번 눌러도 한 번만
    done = true;
    onExit();
  }

  const stop = el('button', { type: 'button', className: 'quiet stare-stop', text: '그만 보기' });
  stop.addEventListener('click', (event) => {
    event.stopPropagation();
    leave();
  });

  const hint = el('p', { className: 'stare-hint', text: '불멍 중 · 화면을 누르면 돌아가요' });
  const node = el('div', { className: 'stare-overlay' }, [hint, stop]);
  node.addEventListener('pointerup', (event) => {
    event.stopPropagation();
    leave();
  });
  // 캔버스로 눌림이 새지 않게 한다(불멍 중에는 걷지 않는다)
  ['pointerdown', 'pointermove', 'click', 'wheel', 'touchstart', 'touchend'].forEach((type) => {
    node.addEventListener(type, (event) => event.stopPropagation());
  });

  return { node, dispose: () => node.remove() };
}
