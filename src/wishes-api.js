// 소원 종이 서버 연결(Supabase 주소로 직접 요청, 새 라이브러리 없음). 서버 모양은 여기서만 알고, 바깥에는 쉬운 값만 준다.
import { cleanWish, isWish } from './wish-text.js';

const REASONS = { wishes_full: 'full', wishes_closed: 'closed', invalid_wish: 'invalid' };

export function createWishesApi({ url, key, fetch: request = globalThis.fetch }) {
  const headers = { apikey: key, 'Content-Type': 'application/json' };

  // 걸린 소원 개수만(글은 관리자만 볼 수 있어서 앱은 읽지 못한다). 못 받으면 null(화면은 있던 값을 그대로 둔다).
  async function countWishes() {
    try {
      const response = await request(`${url}/rest/v1/rpc/wish_count`, { method: 'POST', headers, body: '{}' });
      if (!response.ok) return null;
      const total = await response.json();
      return Number.isInteger(total) && total >= 0 ? total : null;
    } catch {
      return null; // 인터넷이 끊겨도 마을은 계속 쓸 수 있어야 해서 오류를 올리지 않는다
    }
  }

  // 소원 걸기. 결과: { ok: true } 또는 { ok: false, reason: 'invalid' | 'full' | 'closed' | 'network' }
  async function addWish(text) {
    if (!isWish(text)) return { ok: false, reason: 'invalid' };
    try {
      const response = await request(`${url}/rest/v1/rpc/add_wish`, {
        method: 'POST', headers, body: JSON.stringify({ p_body: cleanWish(text) }),
      });
      if (response.ok) return { ok: true };
      const { message } = await response.json().catch(() => ({}));
      return { ok: false, reason: REASONS[message] ?? 'network' };
    } catch {
      return { ok: false, reason: 'network' };
    }
  }

  return { countWishes, addWish };
}
