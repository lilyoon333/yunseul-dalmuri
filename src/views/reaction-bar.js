// 마을 하단의 작은 이모지 리액션 바: 누르면 내 동물 머리 위로 이모지가 떠오른다.
// 채팅창(chat-dock)과 오른쪽 버튼에 겹치지 않게 채팅창 바로 위에 놓인다(world-view의 world-dock).
import { el } from '../dom.js';
import { REACTIONS } from '../reactions.js';

const LABELS = { '❤️': '마음', '👋': '손 흔들기', '👏': '박수', '✨': '반짝', '🌙': '달' };

export function createReactionBar({ onReact }) {
  const buttons = REACTIONS.map((emoji) => {
    const label = LABELS[emoji] ?? emoji;
    const button = el('button', {
      type: 'button', className: 'reaction-button', 'aria-label': `${label} 보내기`, title: label, text: emoji,
    });
    button.addEventListener('click', () => {
      onReact(emoji);
      button.blur(); // 초점이 남아 Space가 이 버튼을 다시 누르지 않게
    });
    return button;
  });
  const bar = el('div', { className: 'reaction-bar', role: 'group', 'aria-label': '이모지 리액션' }, buttons);
  // 여기서 시작한 손가락·마우스 조작이 3D 걷기·둘러보기로 새지 않게 한다
  ['pointerdown', 'pointerup', 'pointermove', 'click', 'wheel', 'touchstart', 'touchend'].forEach((type) => {
    bar.addEventListener(type, (event) => event.stopPropagation());
  });
  return bar;
}
