// 달빛 우체통의 위로 한 마디와 풍등에 적는 소원의 규칙(화면과 무관).
import { cleanWish } from './wish-text.js';

// 지친 하루를 다독이는 짧은 말들. 무작위로 하나씩 건넨다.
export const COMFORTS = [
  '오늘 하루도 정말 수고 많았어요. 여기서는 아무것도 안 해도 괜찮아요.',
  '지친 마음은 천천히, 달빛처럼 조용히 데워질 거예요.',
  '잘하고 있어요. 아무도 모르는 그 노력까지 달이 다 보고 있어요.',
  '숨 한 번 고르고, 오늘은 여기까지만 해도 충분해요.',
  '힘든 날엔 힘들다고 말해도 돼요. 곁에 있어 줄 사람이 있어요.',
  '당신의 하루가 조금은 가벼워지길, 달무리가 빌고 있어요.',
  '조금 느려도 괜찮아요. 달도 한 걸음씩 차오르니까요.',
  '마음이 무거울 땐 잠깐 여기 앉아 물소리만 들어요.',
  '당신은 생각보다 단단한 사람이에요. 오늘도 그걸 보여 줬어요.',
  '내일의 나에게, 오늘의 내가 잘 버텼다고 말해 주세요.',
  '이 마을의 불빛은 당신을 위해 켜 두었어요. 언제든 다시 와요.',
  '수고했어요. 진짜로.',
];

// 바로 앞에 뽑은 것과 다른 것을 고른다(연달아 눌러도 같은 말이 반복되지 않게).
export function pickComfort(last = -1, random = Math.random) {
  if (COMFORTS.length <= 1) return 0;
  let index = Math.floor(random() * COMFORTS.length);
  if (index === last) index = (index + 1 + Math.floor(random() * (COMFORTS.length - 1))) % COMFORTS.length;
  return index;
}

// 풍등에 적는 소원: 소원 나무와 같은 규칙(1~30글자, 꺾쇠·제어 문자 없음)으로 다듬는다.
export const cleanLanternWish = (text) => cleanWish(text);
