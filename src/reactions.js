// 이모지 리액션: 정해진 다섯 개만 쓴다(허용 목록 밖의 글자는 보내지도 받지도 않는다).
// 같은 방 사람에게는 글자 대신 이모지 하나와 내 접속 이름표만 보낸다(서버에 남지 않는 일회성 메시지).
export const REACTIONS = ['❤️', '👋', '👏', '✨', '🌙'];
export const REACTION_SECONDS = 2.8; // 동물 머리 위에 떠 있는 시간
export const REACTION_EVERY_MS = 450; // 연타 방지: 이 시간에 한 번까지만

export const isReaction = (value) => typeof value === 'string' && REACTIONS.includes(value);

export const canReact = ({ lastAt, now }) => now - lastAt >= REACTION_EVERY_MS;

// 같은 방에서 받은 리액션을 읽는다. 허용 목록 밖이거나 내가 보낸 것이면(내 화면엔 이미 떠 있다) null.
export function readReaction(raw, selfKey) {
  if (!raw || typeof raw !== 'object') return null;
  const senderKey = typeof raw.senderKey === 'string' ? raw.senderKey.slice(0, 64) : '';
  if (!senderKey || senderKey === selfKey) return null;
  return isReaction(raw.emoji) ? { senderKey, emoji: raw.emoji } : null;
}
