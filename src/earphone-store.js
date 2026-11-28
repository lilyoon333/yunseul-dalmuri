// "2인실이라면 이어폰을 써 주세요" 안내를 이미 봤는지를 내 폰에 기억한다(spec R7). 남는 것은 "봤다" 표시 하나뿐이다(ADR 0001).
import { createLocalValue } from './local-value.js';

export const EARPHONE_KEY = 'calm-space.earphone-seen';

export function createEarphoneStore({ getStorage } = {}) {
  const seen = createLocalValue({ key: EARPHONE_KEY, isValid: (value) => value === '1', getStorage });
  return { hasSeen: () => seen.load() === '1', markSeen: () => seen.save('1') };
}
