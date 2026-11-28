// 별똥별 계산(화면과 무관). 시각만 알면 언제 어디에 나타나는지 정해져서, 누가 열어도 같은 하늘이다.
// 7초마다 한 번씩 "나타날까?"를 정하고, 나타나면 1.3초 동안 카메라가 바라보는 쪽 하늘을 가로지른다.
import { seededRandom } from './random.js';

export const SLOT_SECONDS = 7;
export const DURATION = 1.3;
const RADIUS = 140;
const TRAIL_POINTS = 14;
const TRAIL_STEP = 0.03; // 진행(0~1) 단위로 꼬리 점 사이 간격
const APPEAR_CHANCE = 0.85;

function onSky(azimuth, elevation) {
  return {
    x: RADIUS * Math.cos(elevation) * Math.sin(azimuth),
    y: RADIUS * Math.sin(elevation),
    z: RADIUS * Math.cos(elevation) * Math.cos(azimuth),
  };
}

// slotYaw: 이 칸이 시작될 때 카메라의 좌우 방향. 도중에 카메라를 돌려도 별똥별은 제 길로 간다.
export function shootingStar(seconds, slotYaw) {
  const slot = Math.floor(seconds / SLOT_SECONDS);
  const random = seededRandom(slot * 977 + 13);
  if (random() > APPEAR_CHANCE) return null;

  const startsAt = slot * SLOT_SECONDS + random() * (SLOT_SECONDS - DURATION - 0.5);
  const elapsed = seconds - startsAt;
  if (elapsed < 0 || elapsed > DURATION) return null;

  const side = random() < 0.5 ? -1 : 1;
  // 세로로 긴 폰 화면은 좌우 시야가 약 ±0.3라디안뿐이라, 그 안에서 시작해 짧게 가로지른다.
  const azimuth0 = slotYaw + Math.PI + (random() - 0.5) * 0.4;
  const elevation0 = 0.14 + random() * 0.14;
  const sweep = 0.25 + random() * 0.15;
  const pointAt = (p) => onSky(azimuth0 + side * sweep * p, elevation0 - 0.1 * p);

  const progress = elapsed / DURATION;
  const trail = Array.from({ length: TRAIL_POINTS }, (_, i) => pointAt(Math.max(0, progress - i * TRAIL_STEP)));
  return { progress, head: trail[0], trail };
}
