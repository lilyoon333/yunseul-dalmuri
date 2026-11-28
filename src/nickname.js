// 닉네임 규칙(화면과 무관). 내가 정한 별명이고 최대 8글자다. 실명이나 계정이 아니며 내 폰에만 저장한다(ADR 0001).
export const MAX_NICKNAME = 8;

const ADJECTIVES = ['포근한', '따뜻한', '느긋한', '졸린', '반짝이는', '조용한', '씩씩한', '말랑한', '향긋한', '든든한', '수줍은', '폭신한'];
const length = (text) => Array.from(text).length;

// 빈칸을 정리하고, 제어 문자와 꺾쇠(<, >)를 지우고, 8글자(글자 단위)까지만 남긴다. 닉네임이 될 수 없으면 ''.
export function cleanNickname(text) {
  if (typeof text !== 'string') return '';
  const plain = text
    .normalize('NFC')
    .replace(/[\t\n\r\v\f]/g, ' ')
    .replace(/[\u0000-\u001f\u007f-\u009f<>]/g, '')
    .replace(/ +/g, ' ')
    .trim();
  return Array.from(plain).slice(0, MAX_NICKNAME).join('').trim();
}

export function isNickname(value) {
  return typeof value === 'string' && value !== '' && value === cleanNickname(value);
}

// 자동 닉네임: "형용사 + 동물 짧은 이름"(예: 포근한 고양이). 8글자를 넘는 조합은 빼고 고른다.
export function randomNickname(shortName, random = Math.random) {
  const fits = ADJECTIVES.filter((adjective) => length(`${adjective} ${shortName}`) <= MAX_NICKNAME);
  if (fits.length === 0) return cleanNickname(shortName);
  return `${fits[Math.floor(random() * fits.length)]} ${shortName}`;
}
