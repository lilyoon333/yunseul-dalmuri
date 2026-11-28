// 모임터 인사말(spec R31): 미리 정해진 12개뿐이다. 다른 사람에게는 글자가 아니라 번호만 가고, 받은 쪽이 이 목록에서 찾는다.
// 그래서 임의의 글을 보낼 수 없고(부적절한 글 없음), 기록도 남지 않는다(ADR 0003).
export const PHRASES = [
  '안녕하세요', '반가워요', '수고했어요', '오늘도 힘내요', '같이 쉬어요', '조용히 있을게요',
  '고마워요', '맛있게 드세요', '좋은 밤이에요', '파이팅!', '잘 자요', '또 만나요',
];
export const BUBBLE_SECONDS = 4;    // 말풍선이 떠 있는 시간
export const SAY_EVERY_MS = 1000;   // 인사말은 이보다 자주 보낼 수 없다(연타 방지)

export const phraseAt = (index) => (Number.isInteger(index) && index >= 0 && index < PHRASES.length ? PHRASES[index] : null);
export const canSay = ({ lastAt, now }) => now - lastAt >= SAY_EVERY_MS;
