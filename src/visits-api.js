// 방문 기록 서버 연결(Supabase 주소로 직접 요청, 새 라이브러리 없음). 기록은 관리자만 대시보드에서 본다.
// 서버 모양은 여기서만 알고, 바깥에는 쉬운 값만 준다. 실패해도 마을 입장을 막지 않는다.
import { cleanNickname } from './nickname.js';

export function createVisitsApi({ url, key, fetch: request = globalThis.fetch }) {
  const headers = { apikey: key, 'Content-Type': 'application/json' };

  // 마을에 들어올 때 한 번 남긴다. 저장되면 true, 안 되면(인터넷 끊김·서버 문제) 조용히 false.
  async function addVisit({ nickname, animalId, roomKey = null }) {
    const name = cleanNickname(nickname);
    if (!name || typeof animalId !== 'string' || animalId === '') return false;
    try {
      const response = await request(`${url}/rest/v1/rpc/add_visit`, {
        method: 'POST', headers,
        body: JSON.stringify({ p_nickname: name, p_animal_id: animalId, p_room_key: roomKey ?? null }),
      });
      return response.ok; // 화면에는 아무것도 알리지 않는다(기록은 관리자만 보는 값)
    } catch {
      return false; // 인터넷이 끊겨도 마을은 계속 쓸 수 있어야 해서 오류를 올리지 않는다
    }
  }

  return { addVisit };
}
