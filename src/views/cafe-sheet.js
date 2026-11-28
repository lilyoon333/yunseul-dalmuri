// 카페 시트: 알바생에게 따뜻한 음료 한 잔을 받아 손에 들고 마을을 걷는다.
import { el } from '../dom.js';
import { DRINKS } from '../drinks.js';

// drink: 지금 들고 있는 음료 id(없으면 null). onChoose(id)로 고르고, onClose()로 그냥 나간다.
export function renderCafeSheet({ drink, onChoose, onClose }) {
  const rows = DRINKS.map((item) => {
    const line = el('button', {
      type: 'button',
      className: 'drink-row',
      'aria-pressed': String(drink === item.id),
    }, [
      el('span', { className: 'drink-emoji', 'aria-hidden': 'true', text: item.emoji }),
      el('span', { className: 'drink-body' }, [
        el('span', { className: 'drink-name', text: item.name }),
        el('span', { className: 'drink-note', text: item.note }),
      ]),
      el('span', { className: 'drink-state', 'aria-hidden': 'true', text: drink === item.id ? '들고 있어요' : '' }),
    ]);
    line.addEventListener('click', () => onChoose(item.id));
    return line;
  });

  const close = el('button', { type: 'button', className: 'quiet', text: '그냥 구경할게요' });
  close.addEventListener('click', onClose);

  const held = DRINKS.find((item) => item.id === drink);
  const lead = held
    ? `지금 ${held.name} 한 잔을 들고 있어요. 다른 음료로 바꿀 수도 있어요.`
    : '따뜻한 음료나 시원한 아이스 음료를 한 잔 받아 손에 들고 마을을 걸어 보세요.';

  return el('section', { className: 'sheet cafe-sheet', 'aria-label': '윤슬 카페' }, [
    el('h2', { className: 'sheet-title', tabindex: '-1', 'data-autofocus': '', text: '☕ 윤슬 카페' }),
    el('p', { className: 'lead', text: lead }),
    el('div', { className: 'drink-list', role: 'group', 'aria-label': '음료' }, rows),
    el('p', { className: 'lead drink-hint', text: '화면 오른쪽의 "마시기" 버튼으로 다 마실 수 있어요.' }),
    close,
  ]);
}
