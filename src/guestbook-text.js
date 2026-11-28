// 방명록 한 줄 메모 다듬기(화면과 무관). 서버(add_guestbook)의 검사와 같은 규칙:
// 1~60글자, 꺾쇠(<, >)·제어 문자 없음, 앞뒤 빈칸 없음.
export const MAX_MEMO = 60;

export function cleanMemo(text) {
  const plain = String(text ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[<>\p{Cc}]/gu, '')
    .replace(/ {2,}/g, ' ')
    .trim();
  return Array.from(plain).slice(0, MAX_MEMO).join('').trim(); // 이모지가 반쪽으로 잘리지 않게 글자(코드 포인트) 단위로 센다
}

export const isMemo = (text) => cleanMemo(text).length > 0;
