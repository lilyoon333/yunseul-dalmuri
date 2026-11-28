// VL_0107 소원 나무 시트: 노란 종이에 소원을 적어 건다. 걸린 소원의 글은 이 앱을 만든 사람만 볼 수 있어서 개수만 보여 준다.
import { el } from '../dom.js';
import { MAX_WISH, cleanWish } from '../wish-text.js';
import { countLabel } from '../wish-list.js';

const MESSAGES = {
  done: '소원을 걸었어요 ✨',
  invalid: '소원을 적어 주세요.',
  full: '나무가 가득 찼어요. 다른 소원이 지나가면 다시 걸어 보세요.',
  closed: '소원 나무는 12월 25일까지였어요.',
  network: '지금은 걸 수 없어요. 잠시 뒤에 다시 해 주세요.',
};

export function renderWishSheet({ onSubmit, onClose }) {
  const total = el('p', { className: 'wish-total', text: countLabel(0) });
  const input = el('input', { className: 'wish-input', type: 'text', maxlength: String(MAX_WISH), placeholder: '소원을 적어 주세요', 'aria-label': '소원', autocomplete: 'off' });
  const count = el('span', { className: 'wish-count', text: `0/${MAX_WISH}` });
  const status = el('p', { className: 'wish-status', role: 'status' });
  const submit = el('button', { type: 'button', className: 'primary', text: '소원 걸기' });
  const close = el('button', { type: 'button', className: 'quiet', text: '닫기' });

  let sending = false;
  async function send() {
    if (sending) return; // 빠르게 두 번 눌러도 한 번만 건다
    sending = true;
    submit.disabled = true;
    const result = await onSubmit(input.value);
    sending = false;
    submit.disabled = false;
    status.textContent = MESSAGES[result.ok ? 'done' : result.reason];
    if (result.ok) {
      input.value = '';
      count.textContent = `0/${MAX_WISH}`;
    }
  }
  input.addEventListener('input', () => { count.textContent = `${Array.from(cleanWish(input.value)).length}/${MAX_WISH}`; });
  input.addEventListener('keydown', (event) => { if (event.key === 'Enter') send(); });
  submit.addEventListener('click', send);
  close.addEventListener('click', onClose);

  function setCount(count) {
    total.textContent = countLabel(count);
  }

  const node = el('section', { className: 'sheet wish-sheet', 'aria-label': '소원 나무' }, [
    el('h2', { className: 'sheet-title', tabindex: '-1', 'data-autofocus': '', text: '소원 나무' }),
    el('p', { className: 'lead', text: '노란 종이에 소원을 적어 걸어요. 이름은 남지 않고, 적은 글은 이 앱을 만든 사람만 볼 수 있어요.' }),
    total,
    el('div', { className: 'wish-row' }, [input, count]),
    status, submit, close,
  ]);
  return { node, setCount };
}
