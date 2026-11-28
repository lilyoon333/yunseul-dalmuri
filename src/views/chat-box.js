// 마을 화면 아래의 작은 채팅창. 최근 메시지만 보여 주고(저장하지 않음), 접었다 펼 수 있다.
// 채팅창·입력창에서 생긴 손가락·키 입력은 3D 조작으로 새지 않게 막는다(stopPropagation).
import { el } from '../dom.js';

const MAX_SHOWN = 20;   // 화면에 남기는 최근 메시지 수
const MAX_WHO = 10;     // 닉네임이 길어도 줄을 잡아먹지 않게

// onSend(text): 보내기. true를 돌려주면 입력창을 비운다.
export function createChatBox({ onSend, maxLength }) {
  let lastId = '';
  const log = el('div', { className: 'chat-log', role: 'log', 'aria-live': 'polite', 'aria-label': '채팅 기록' });
  const empty = el('p', { className: 'chat-empty', text: '아직 대화가 없어요' });
  log.append(empty);

  const note = el('p', { className: 'chat-note', hidden: '' });
  const toggle = el('button', {
    type: 'button', className: 'chat-toggle', 'aria-expanded': 'true', text: '채팅 접기',
  });
  const head = el('div', { className: 'chat-head' }, [el('p', { className: 'chat-title', text: '채팅' }), note, toggle]);

  const input = el('input', {
    type: 'text', className: 'chat-input', placeholder: '메시지 입력...', maxlength: String(maxLength),
    enterkeyhint: 'send', autocomplete: 'off', 'aria-label': '메시지 입력',
  });
  const send = el('button', { type: 'button', className: 'chat-send', text: '보내기' });
  const form = el('div', { className: 'chat-form' }, [input, send]);

  const dock = el('div', { className: 'chat-dock', role: 'group', 'aria-label': '채팅' }, [head, log, form]);

  function submit() {
    if (onSend(input.value)) {
      input.value = '';
      input.focus({ preventScroll: true });
    }
  }

  send.addEventListener('click', () => {
    submit();
    send.blur(); // 초점이 남아 Space가 이 버튼을 다시 누르지 않게
  });
  input.addEventListener('keydown', (event) => {
    event.stopPropagation(); // WASD·방향키·Space가 3D 걷기·점프로 가지 않게
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      submit();
    }
  });
  // 키를 뗄 때도 마찬가지(입력창에서 누른 키를 걷기에서 지운다).
  input.addEventListener('keyup', (event) => event.stopPropagation());
  head.addEventListener('keydown', (event) => event.stopPropagation());

  toggle.addEventListener('click', () => {
    const collapsed = dock.classList.toggle('is-collapsed');
    toggle.setAttribute('aria-expanded', String(!collapsed));
    toggle.textContent = collapsed ? '채팅 펼치기' : '채팅 접기';
    if (!collapsed) log.scrollTop = log.scrollHeight;
  });

  // 3D 화면(캔버스)으로 눌림·휠이 새지 않게. 채팅창 위에서 시작한 끌기는 둘러보기·걷기가 아니다.
  ['pointerdown', 'pointerup', 'pointermove', 'click', 'wheel', 'touchstart', 'touchend'].forEach((type) => {
    dock.addEventListener(type, (event) => event.stopPropagation());
  });

  return {
    node: dock,
    // { id, nickname, text, mine }: 같은 id는 한 번만 보여 준다(내 메시지가 두 번 오지 않게).
    addMessage({ id, nickname, text, mine = false }) {
      if (!text) return;
      if (id) {
        if (lastId === id) return;
        lastId = id;
      }
      empty.hidden = true;
      const who = Array.from(nickname || '이웃').slice(0, MAX_WHO).join('');
      const line = el('p', { className: mine ? 'chat-line is-mine' : 'chat-line' }, [
        el('span', { className: 'chat-who', text: `${who}: ` }),
        el('span', { text }),
      ]);
      log.append(line);
      while (log.querySelectorAll('.chat-line').length > MAX_SHOWN) log.querySelector('.chat-line').remove();
      log.scrollTop = log.scrollHeight;
    },
    // 채팅창 머리에 붙는 짧은 안내(혼자 마을인지 등). 빈 글이면 숨긴다.
    setNote(text) {
      note.textContent = text;
      note.hidden = !text;
    },
    focusInput() {
      input.focus({ preventScroll: true });
    },
  };
}
