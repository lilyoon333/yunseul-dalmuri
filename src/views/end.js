// CM_0100 쉼 끝: "수고했어요"와 두 선택지만 보인다(spec R8). 종소리 한 번은 소리 단계에서 더한다.
import { el } from '../dom.js';

export function renderEndPanel({ onAgain, onBack }) {
  const again = el('button', { type: 'button', className: 'primary', text: '한 번 더 쉬기' });
  again.addEventListener('click', onAgain);
  const back = el('button', { type: 'button', className: 'quiet', text: '마을로 돌아가기' });
  back.addEventListener('click', onBack);

  return el('section', { className: 'panel', 'aria-label': '쉼 끝' }, [
    el('h2', { className: 'sheet-title', tabindex: '-1', 'data-autofocus': '', text: '수고했어요' }),
    el('p', { className: 'lead', text: '잠깐이었지만, 온전히 내 시간이었어요.' }),
    again,
    back,
  ]);
}
