// 방명록 흐름: 시트를 열고 닫고, 최근 한 줄 메모를 받아 와서 보여 주고, 내 한 줄을 남긴다.
// 서버 연결은 guestbook-api.js, 시트 화면은 guestbook-sheet.js가 맡는다.
import { renderGuestbookSheet } from './guestbook-sheet.js';

export function createGuestbookFlow({ root, api, nickname, animalId, roomKey = null }) {
  let sheet = null;
  let token = 0; // 늦게 도착한 예전 응답이 새 목록을 덮지 않게

  async function load() {
    const mine = (token += 1);
    const entries = await api.listRecent(roomKey);
    if (mine !== token || !sheet) return;
    sheet.setEntries(entries);
  }

  async function submit(text) {
    const result = await api.addMemo({ nickname, animalId, body: text, roomKey });
    if (result.ok) await load();
    return result;
  }

  function close() {
    token += 1;
    sheet?.node.remove();
    sheet = null;
  }

  function open() {
    if (sheet) return;
    sheet = renderGuestbookSheet({ onSubmit: submit, onClose: close });
    root.append(sheet.node);
    sheet.node.querySelector('[data-autofocus]')?.focus({ preventScroll: true });
    load();
  }

  return { open, close, isOpen: () => sheet !== null, dispose: close };
}
