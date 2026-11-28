// 오늘의 방명록 시트: 마을에 다녀간 사람들이 남긴 한 줄 메모를 최근 것부터 보여 주고, 내 한 줄도 바로 남긴다.
// 닉네임과 고른 동물만 보이고, 입력창의 키보드 입력은 3D 걷기로 새지 않게 막는다(stopPropagation).
import { el } from '../dom.js';
import { MAX_MEMO, cleanMemo } from '../guestbook-text.js';
import { findAnimal } from '../animals.js';

const MESSAGES = {
  done: '한 줄 남겼어요 📝',
  invalid: '한 줄을 적어 주세요.',
  network: '지금은 남길 수 없어요. 잠시 뒤에 다시 해 주세요.',
  load: '지금은 방명록을 불러오지 못했어요.',
  empty: '아직 남긴 메모가 없어요. 첫 한 줄을 남겨 보세요.',
};

// "방금", "3분 전", "2시간 전", 그보다 오래되면 시각(기기 시간대).
function timeLabel(iso, now) {
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return '';
  const minutes = Math.floor(Math.max(0, now - then) / 60000);
  if (minutes < 1) return '방금';
  if (minutes < 60) return `${minutes}분 전`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)}시간 전`;
  return new Date(then).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
}

function memoLine(memo, now) {
  const animal = findAnimal(memo.animalId);
  return el('li', { className: 'guestbook-line' }, [
    el('p', { className: 'guestbook-who' }, [
      el('span', { className: 'guestbook-name', text: memo.nickname || '이웃' }),
      animal ? el('span', { className: 'guestbook-animal', text: animal.name }) : el('span'),
      el('span', { className: 'guestbook-time', text: timeLabel(memo.createdAt, now) }),
    ]),
    el('p', { className: 'guestbook-body', text: memo.body }),
  ]);
}

// onSubmit(text) → { ok, reason }. onClose() → 시트를 닫는다.
export function renderGuestbookSheet({ onSubmit, onClose, now = Date.now() }) {
  const list = el('ul', { className: 'guestbook-list', 'aria-label': '최근 방명록' });
  const empty = el('p', { className: 'guestbook-empty', text: '불러오는 중이에요…' });
  const input = el('input', {
    className: 'guestbook-input', type: 'text', maxlength: String(MAX_MEMO),
    placeholder: '한 줄 남겨 주세요', 'aria-label': '방명록 한 줄', enterkeyhint: 'send', autocomplete: 'off',
  });
  const count = el('span', { className: 'guestbook-count', text: `0/${MAX_MEMO}` });
  const status = el('p', { className: 'guestbook-status', role: 'status' });
  const submit = el('button', { type: 'button', className: 'primary', text: '남기기' });
  const close = el('button', { type: 'button', className: 'quiet', text: '닫기' });

  let sending = false;
  async function send() {
    if (sending) return; // 빠르게 두 번 눌러도 한 번만 남긴다
    const text = cleanMemo(input.value);
    if (!text) {
      status.textContent = MESSAGES.invalid;
      return;
    }
    sending = true;
    submit.disabled = true;
    const result = await onSubmit(text);
    sending = false;
    submit.disabled = false;
    status.textContent = MESSAGES[result.ok ? 'done' : result.reason];
    if (result.ok) {
      input.value = '';
      count.textContent = `0/${MAX_MEMO}`;
    }
  }

  input.addEventListener('input', () => {
    count.textContent = `${Array.from(cleanMemo(input.value)).length}/${MAX_MEMO}`;
  });
  input.addEventListener('keydown', (event) => {
    event.stopPropagation(); // WASD·방향키·Space가 3D 걷기·점프로 가지 않게
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      send();
    }
  });
  input.addEventListener('keyup', (event) => event.stopPropagation());
  submit.addEventListener('click', () => {
    send();
    submit.blur(); // 초점이 남아 Space가 이 버튼을 다시 누르지 않게
  });
  close.addEventListener('click', onClose);

  const node = el('section', { className: 'sheet guestbook-sheet', 'aria-label': '오늘의 방명록' }, [
    el('h2', { className: 'sheet-title', tabindex: '-1', 'data-autofocus': '', text: '오늘의 방명록' }),
    el('p', { className: 'lead', text: '마을에 다녀간 사람들이 한 줄씩 남겨요. 닉네임과 고른 동물만 보여요.' }),
    empty, list,
    el('div', { className: 'guestbook-row' }, [input, count]),
    status, submit, close,
  ]);

  // 시트 위에서 시작한 손가락·키 입력이 3D 화면으로 새지 않게 한다(채팅창과 같은 방식).
  ['pointerdown', 'pointerup', 'pointermove', 'click', 'wheel', 'touchstart', 'touchend'].forEach((type) => {
    node.addEventListener(type, (event) => event.stopPropagation());
  });

  return {
    node,
    // entries: 목록 또는 null(못 받음). 못 받으면 목록은 비우지 않고 안내만 바꾼다.
    setEntries(entries) {
      if (entries === null) {
        empty.hidden = false;
        empty.textContent = MESSAGES.load;
        return;
      }
      list.replaceChildren(...entries.map((memo) => memoLine(memo, now())));
      empty.hidden = entries.length > 0;
      empty.textContent = entries.length === 0 ? MESSAGES.empty : '';
    },
  };
}
