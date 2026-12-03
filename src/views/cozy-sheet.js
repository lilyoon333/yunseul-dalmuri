// 달밤 놀이 시트: 소원 풍등·종이배·스파클라·폴라로이드·달빛 우체통·그네를 한 곳에 모은 작은 메뉴.
import { el } from '../dom.js';
import { MAX_WISH } from '../wish-text.js';

// onWishLantern(text) → 띄웠는지, onComfort() · onBoat() · onPolaroid() · onSparkler() · onBouquet() · onSwing() → 실행
export function renderCozySheet({ onWishLantern, onComfort, onBoat, onPolaroid, onSparkler, onBouquet, bouquetOn, onSwing, onClose }) {
  const input = el('input', {
    className: 'cozy-input', type: 'text', maxlength: String(MAX_WISH),
    placeholder: '하늘에 띄울 짧은 소원', 'aria-label': '풍등에 적을 소원', autocomplete: 'off',
  });
  const float = el('button', { type: 'button', className: 'cozy-mini', text: '띄우기' });
  const status = el('p', { className: 'cozy-status', role: 'status' });

  function send() {
    if (!input.value.trim()) {
      status.textContent = '소원을 한 줄 적어 주세요.';
      return;
    }
    if (onWishLantern(input.value)) status.textContent = '';
  }
  float.addEventListener('click', send);
  input.addEventListener('keydown', (event) => { if (event.key === 'Enter') send(); });

  const action = (text, run) => {
    const button = el('button', { type: 'button', className: 'cozy-action', text });
    button.addEventListener('click', () => {
      button.blur();
      run();
    });
    return button;
  };

  const close = el('button', { type: 'button', className: 'quiet', text: '닫기' });
  close.addEventListener('click', onClose);

  const node = el('section', { className: 'sheet cozy-sheet', 'aria-label': '달밤 놀이' }, [
    el('h2', { className: 'sheet-title', tabindex: '-1', 'data-autofocus': '', text: '달밤 놀이' }),
    el('p', { className: 'lead', text: '하고 싶은 걸 천천히 골라요' }),
    el('div', { className: 'cozy-wish' }, [
      el('span', { className: 'cozy-wish-title', text: '🏮 소원 풍등' }),
      el('div', { className: 'cozy-wish-row' }, [input, float]),
    ]),
    status,
    el('div', { className: 'cozy-grid' }, [
      action('💌 위로 한 마디', onComfort),
      action('⛵ 종이배 띄우기', onBoat),
      action('🎇 스파클라 켜기', onSparkler),
      action(bouquetOn ? '💐 꽃다발 내려놓기' : '💐 꽃다발 들기', onBouquet),
      action('📸 폴라로이드 저장', onPolaroid),
      action('🪑 달빛 그네 앉기', onSwing),
    ]),
    close,
  ]);
  return { node };
}
