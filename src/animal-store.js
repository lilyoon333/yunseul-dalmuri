// 내가 고른 동물을 내 폰에 기억한다. 남는 것은 동물 번호표 하나뿐이다(이름·시각 없음, ADR 0001).
import { isAnimalId } from './animals.js';
import { createLocalValue } from './local-value.js';

export const ANIMAL_KEY = 'calm-space.animal';

export function createAnimalStore(getStorage) {
  return createLocalValue({ key: ANIMAL_KEY, isValid: isAnimalId, getStorage });
}
