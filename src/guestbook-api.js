// 방명록 서버 연결(Supabase 주소로 직접 요청, 새 라이브러리 없음).
// 서버 모양은 여기서만 알고, 바깥에는 쉬운 값만 준다. 실패해도 마을은 그대로 쓸 수 있다.
import { cleanMemo, isMemo } from './guestbook-text.js';

const MAX_SHOWN = 30;

function readMemo(row) {
  if (!row || typeof row !== 'object') return null;
  const { id, nickname, animal_id: animalId, body, created_at: createdAt } = row;
  if (typeof body !== 'string' || body.trim() === '') return null;
  return {
    id: typeof id === 'string' ? id : '',
    nickname: typeof nickname === 'string' ? nickname : '',
    animalId: typeof animalId === 'string' ? animalId : '',
    body,
    createdAt: typeof createdAt === 'string' ? createdAt : '',
  };
}

export function createGuestbookApi({ url, key, fetch: request = globalThis.fetch }) {
  const headers = { apikey: key, 'Content-Type': 'application/json' };

  // 최근 30개 한 줄 메모(최신순). 방(roomKey)별로 나뉜다. 못 받으면 null(화면은 안내만 바꾼다).
  async function listRecent(roomKey = null) {
    try {
      const response = await request(`${url}/rest/v1/rpc/list_guestbook`, {
        method: 'POST', headers,
        body: JSON.stringify({ p_room_key: roomKey ?? null }),
      });
      if (!response.ok) return null;
      const rows = await response.json();
      if (!Array.isArray(rows)) return null;
      return rows.map(readMemo).filter(Boolean).slice(0, MAX_SHOWN);
    } catch {
      return null; // 인터넷이 끊겨도 마을은 계속 쓸 수 있어야 해서 오류를 올리지 않는다
    }
  }

  // 한 줄 남기기. 결과: { ok: true } 또는 { ok: false, reason: 'invalid' | 'network' }
  async function addMemo({ nickname, animalId, body, roomKey = null }) {
    const text = cleanMemo(body);
    if (!isMemo(text) || typeof nickname !== 'string' || nickname.trim() === '' || typeof animalId !== 'string' || animalId === '') {
      return { ok: false, reason: 'invalid' };
    }
    try {
      const response = await request(`${url}/rest/v1/rpc/add_guestbook`, {
        method: 'POST', headers,
        body: JSON.stringify({ p_nickname: nickname, p_animal_id: animalId, p_body: text, p_room_key: roomKey ?? null }),
      });
      if (response.ok) return { ok: true };
      const { message } = await response.json().catch(() => ({}));
      return { ok: false, reason: message === 'guestbook_invalid' ? 'invalid' : 'network' };
    } catch {
      return { ok: false, reason: 'network' };
    }
  }

  return { listRecent, addMemo };
}
