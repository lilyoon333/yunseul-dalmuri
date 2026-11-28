// 소원 나무 흐름: 시트를 열고 닫고, 걸린 소원 개수를 가끔 새로 받아 와서 나무 종이와 시트에 반영한다.
// 서버 연결은 wishes-api.js, 시트 화면은 wish-sheet.js, 나무 모양은 world(scene.js)가 맡는다.
import { renderWishSheet } from './wish-sheet.js';

const REFRESH_MS = 8000; // 다른 사람이 건 소원 개수를 8초마다 확인한다(실시간 연결 대신 가볍게)

export function createWishFlow({ world, root, api }) {
  let total = 0;
  let sheet = null;

  function apply(next) {
    if (next === null) return; // 못 받았으면 있던 개수를 그대로 둔다
    total = next;
    world.setWishCount(total);
    sheet?.setCount(total);
  }
  const refresh = async () => { if (!document.hidden) apply(await api.countWishes()); };

  async function submit(text) {
    const result = await api.addWish(text);
    if (result.ok) await refresh();
    return result;
  }

  function close() {
    sheet?.node.remove();
    sheet = null;
  }

  function open() {
    if (sheet) return;
    sheet = renderWishSheet({ onSubmit: submit, onClose: close });
    sheet.setCount(total);
    root.append(sheet.node);
    sheet.node.querySelector('[data-autofocus]')?.focus({ preventScroll: true });
    refresh();
  }

  refresh();
  const timer = setInterval(refresh, REFRESH_MS);

  return { open, close, isOpen: () => sheet !== null, dispose: () => { clearInterval(timer); close(); } };
}
