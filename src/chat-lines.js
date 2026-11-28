// 모임터 인사말(spec R31): 미리 정해진 12개뿐이다. 다른 사람에게는 글자가 아니라 번호만 가고, 받은 쪽이 이 목록에서 찾는다.
// 그래서 임의의 글을 보낼 수 없고(부적절한 글 없음), 기록도 남지 않는다(ADR 0003).
// 자유 채팅도 같은 원칙이다: 서버에 저장하지 않고 같은 방 사람에게만 바로 보여 준다(브로드캐스트 1회).
import { cleanNickname } from './nickname.js';

export const PHRASES = [
  '안녕하세요', '반가워요', '수고했어요', '오늘도 힘내요', '같이 쉬어요', '조용히 있을게요',
  '고마워요', '맛있게 드세요', '좋은 밤이에요', '파이팅!', '잘 자요', '또 만나요',
];
export const BUBBLE_SECONDS = 4;    // 말풍선이 떠 있는 시간
export const SAY_EVERY_MS = 1000;   // 인사말은 이보다 자주 보낼 수 없다(연타 방지)

export const phraseAt = (index) => (Number.isInteger(index) && index >= 0 && index < PHRASES.length ? PHRASES[index] : null);
export const canSay = ({ lastAt, now }) => now - lastAt >= SAY_EVERY_MS;

// 자유 채팅(마을 하단 채팅창): 한 번에 80자까지, 0.5초에 한 번까지 보낼 수 있다.
export const MAX_CHAT_LENGTH = 80;
export const CHAT_EVERY_MS = 500;

// 채팅 글 정리: 줄바꿈은 한 칸으로, 제어 문자와 꺾쇠(<, >)는 지우고, 앞뒤 공백을 없애고 80자(글자 단위)까지 남긴다. 비면 ''.
export function cleanChat(text) {
  if (typeof text !== 'string') return '';
  const plain = text
    .normalize('NFC')
    .replace(/[\t\n\r\v\f]+/g, ' ')
    .replace(/[\u0000-\u001f\u007f-\u009f<>]/g, '')
    .replace(/ +/g, ' ')
    .trim();
  return Array.from(plain).slice(0, MAX_CHAT_LENGTH).join('').trim();
}

export const canChat = ({ lastAt, now }) => now - lastAt >= CHAT_EVERY_MS;

// 같은 방에서 받은 채팅 메시지를 읽는다. 모양이 이상하거나 내가 보낸 것이면(자기 메시지 중복) null.
// 보낸 사람이 적은 닉네임도 믿지 않고 cleanNickname으로 다시 정리한다.
export function readChat(raw, selfKey) {
  if (!raw || typeof raw !== 'object') return null;
  const senderKey = typeof raw.senderKey === 'string' ? raw.senderKey.slice(0, 64) : '';
  if (!senderKey || senderKey === selfKey) return null;
  const text = cleanChat(raw.text);
  if (!text) return null;
  const id = typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 64) : `${senderKey}:${Date.now()}:${text}`;
  return { id, senderKey, nickname: cleanNickname(raw.nickname), text };
}
