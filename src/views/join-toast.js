// 마을 입장 알림: 같은 방에 누군가 새로 들어오면 화면 위쪽 가운데에 작은 달밤 토스트를 띄우고
// 3초 남짓 뒤 스르륵 사라진다. 여러 명이 한꺼번에 들어오면 한 명씩 차례로 보여 준다.
import { el } from '../dom.js';

const SHOW_MS = 3200;
const GAP_MS = 350;

export function createJoinToast(root) {
  const line = el('p', { className: 'join-toast' });
  const wrap = el('div', { className: 'join-toast-wrap', role: 'status', 'aria-live': 'polite' });
  wrap.append(line);
  root.append(wrap);
  const queue = [];
  let showing = false;

  function next() {
    const text = queue.shift();
    if (text === undefined) {
      showing = false;
      return;
    }
    showing = true;
    line.textContent = text;
    line.classList.remove('is-on');
    void line.offsetWidth; // 같은 토스트를 다시 켜도 처음부터 페이드인
    line.classList.add('is-on');
    setTimeout(() => {
      line.classList.remove('is-on');
      setTimeout(next, GAP_MS);
    }, SHOW_MS);
  }

  return {
    // "🌙 서윤님이 마을에 들어왔어요"
    announce(text) {
      queue.push(text);
      if (!showing) next();
    },
    dispose() {
      wrap.remove();
    },
  };
}
