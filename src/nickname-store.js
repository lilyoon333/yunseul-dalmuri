// 내가 정한 닉네임을 내 폰에 기억한다. 서버에는 저장하지 않는다(같은 방 사람에게 보이는 것은 접속하는 동안뿐, ADR 0001).
import { isNickname } from './nickname.js';
import { createLocalValue } from './local-value.js';

export const NICKNAME_KEY = 'calm-space.nickname';

export function createNicknameStore(getStorage) {
  return createLocalValue({ key: NICKNAME_KEY, isValid: isNickname, getStorage });
}
