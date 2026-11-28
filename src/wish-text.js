// 소원 글 다듬기(화면과 무관). 서버(add_wish)의 검사와 같은 규칙: 1~30글자, 꺾쇠·제어 문자 없음, 앞뒤 빈칸 없음.
export const MAX_WISH = 30;

export function cleanWish(text) {
  const plain = String(text ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[<>\p{Cc}]/gu, '')
    .replace(/ {2,}/g, ' ')
    .trim();
  return Array.from(plain).slice(0, MAX_WISH).join('').trim(); // 이모지가 반쪽으로 잘리지 않게 글자(코드 포인트) 단위로 센다
}

export const isWish = (text) => cleanWish(text).length > 0;
