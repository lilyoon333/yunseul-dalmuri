// 달빛 우체통이 건네는 위로 한 마디 카드: 화면 가운데의 작은 달밤 카드.
import { el } from '../dom.js';

export function renderComfortCard({ text, onAgain, onClose }) {
  const again = el('button', { type: 'button', className: 'primary', text: '다른 한 마디' });
  again.addEventListener('click', onAgain);
  const close = el('button', { type: 'button', className: 'quiet', text: '닫기' });
  close.addEventListener('click', onClose);

  return {
    node: el('section', { className: 'panel comfort-panel', 'aria-label': '달빛 우체통' }, [
      el('h2', { className: 'sheet-title', tabindex: '-1', 'data-autofocus': '', text: '💌 달빛 우체통' }),
      el('p', { className: 'lead', text: '오늘의 한 마디' }),
      el('p', { className: 'comfort-text', text }),
      again,
      close,
    ]),
  };
}
