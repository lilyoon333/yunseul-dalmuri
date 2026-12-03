// 달밤 놀이 흐름: 놀이 시트를 열고, 소원 풍등·종이배·스파클라·폴라로이드·우체통·그네를 3D 마을과 이어 준다.
// 시트·카드 화면은 cozy-sheet.js·comfort-card.js, 사진 합성은 polaroid.js, 3D 연출은 world(scene.js)가 맡는다.
import { el } from '../dom.js';
import { renderCozySheet } from './cozy-sheet.js';
import { renderComfortCard } from './comfort-card.js';
import { COMFORTS, cleanLanternWish, pickComfort } from '../cozy-lines.js';
import { composePolaroid, downloadPolaroid, loadImage } from '../polaroid.js';

const TOAST_MS = 3200;

export function createCozyFlow({ world, root, onSitSwing }) {
  const wrap = el('div', { className: 'cozy-toast-wrap' });
  root.append(wrap);
  let sheet = null;
  let card = null;
  let toast = null;
  let toastTimer = null;
  let lastComfort = -1;

  function showToast(text) {
    if (toastTimer) clearTimeout(toastTimer);
    toast?.remove();
    toast = el('p', { className: 'cozy-toast', role: 'status', text });
    wrap.append(toast);
    void toast.offsetWidth; // 다시 켜도 스르륵 나타나게
    toast.classList.add('is-on');
    toastTimer = setTimeout(() => {
      toast?.classList.remove('is-on');
      const node = toast;
      toast = null;
      setTimeout(() => node?.remove(), 400);
    }, TOAST_MS);
  }

  function closeSheet() {
    sheet?.node.remove();
    sheet = null;
  }

  function closeCard() {
    card?.remove();
    card = null;
  }

  // 위로 한 마디 카드(우체통·놀이 시트에서 부른다). 바로 앞에 뽑은 말은 피한다.
  function comfort() {
    closeSheet();
    closeCard();
    lastComfort = pickComfort(lastComfort);
    card = renderComfortCard({
      text: COMFORTS[lastComfort],
      onAgain: comfort,
      onClose: closeCard,
    }).node;
    root.append(card);
    card.querySelector('[data-autofocus]')?.focus({ preventScroll: true });
  }

  function floatLantern(text) {
    const clean = cleanLanternWish(text);
    if (!clean) return false;
    world.floatWishLantern(clean);
    closeSheet();
    showToast('🏮 소원 풍등이 하늘로 올라가요');
    return true;
  }

  function launchBoat() {
    world.launchBoat();
    closeSheet();
    showToast('⛵ 종이배가 윤슬 호수에 떠 있어요');
    return true;
  }

  function sparkler() {
    const on = world.toggleSparkler(true);
    closeSheet();
    showToast(on ? '🎇 스파클라가 타닥타닥 피어올라요' : '지금은 불꽃을 켤 수 없어요');
    return on;
  }

  // 꽃다발을 손에 들고 걷는다(다시 누르면 내려놓는다).
  function bouquet() {
    const on = world.toggleBouquet?.();
    closeSheet();
    if (on === undefined) return false;
    showToast(on ? '💐 꽃다발을 들었어요' : '💐 꽃다발을 내려놓았어요');
    return on;
  }

  // 지금 화면을 그대로 담아 폴라로이드 PNG로 내려받는다.
  async function savePolaroid() {
    closeSheet();
    try {
      const image = await loadImage(world.capture());
      const date = new Date();
      downloadPolaroid(composePolaroid(image, { date }), date);
      showToast('📸 달밤 폴라로이드를 저장했어요');
      return true;
    } catch (error) {
      console.error('폴라로이드를 만들지 못했어요', error);
      showToast('사진을 담지 못했어요. 잠시 뒤 다시 해 주세요.');
      return false;
    }
  }

  function sitSwing() {
    closeSheet();
    onSitSwing?.();
  }

  function open() {
    if (sheet) return;
    closeCard();
    sheet = renderCozySheet({
      onWishLantern: floatLantern,
      onComfort: comfort,
      onBoat: launchBoat,
      onSparkler: sparkler,
      onBouquet: bouquet,
      bouquetOn: Boolean(world.getBouquet?.()),
      onPolaroid: savePolaroid,
      onSwing: sitSwing,
      onClose: closeSheet,
    });
    root.append(sheet.node);
    sheet.node.querySelector('[data-autofocus]')?.focus({ preventScroll: true });
  }

  return {
    open, close: closeSheet, isOpen: () => sheet !== null,
    comfort, floatLantern, launchBoat, sparkler, savePolaroid, sitSwing, showToast,
    bouquet,
    dispose() {
      closeSheet();
      closeCard();
      if (toastTimer) clearTimeout(toastTimer);
      toast?.remove();
      wrap.remove();
    },
  };
}
