// CM_0110_B 소리 고르기(쉬는 중에 소리 버튼을 누르면 나온다). 처음 한 번은 이어폰 안내(CM_0120_P)가 먼저 나온다(spec R6·R7).
import { el } from '../dom.js';
import { SOUNDS } from '../sound-plan.js';

// selected: 지금 나는 소리 id나 null. onChoose(id): 소리를 고르거나 끔. onSeen(): 이어폰 안내를 봤다고 기억. onClose(): 닫기.
export function renderSoundPanel({ selected, noticeSeen, onChoose, onSeen, onClose }) {
  const node = el('section', { className: 'sound-panel', 'aria-label': '소리 고르기' });
  const close = el('button', { type: 'button', className: 'quiet', text: '닫기' });
  close.addEventListener('click', onClose);

  function showChoices() {
    const buttons = SOUNDS.map(({ id, name }) => {
      const button = el('button', { type: 'button', className: 'chip', 'aria-pressed': String(id === selected), text: name });
      button.addEventListener('click', () => {
        selected = onChoose(id);
        buttons.forEach((other, index) => other.setAttribute('aria-pressed', String(SOUNDS[index].id === selected)));
      });
      return button;
    });
    node.replaceChildren(
      el('p', { className: 'lead', text: '듣고 싶은 소리를 눌러요. 다시 누르면 꺼져요.' }),
      el('div', { className: 'chips sound-chips', role: 'group', 'aria-label': '쉼 소리' }, buttons),
      close,
    );
  }

  if (noticeSeen) {
    showChoices();
  } else {
    const ok = el('button', { type: 'button', className: 'primary', text: '알겠어요' });
    ok.addEventListener('click', () => {
      onSeen();
      showChoices();
    });
    node.replaceChildren(
      el('p', { className: 'lead', text: '2인실이라면 이어폰을 써 주세요.' }),
      ok,
    );
  }
  return node;
}
