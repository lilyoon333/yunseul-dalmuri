// 연못가의 작은 행동(화면과 무관): 연못을 누르면 물결(spec R16), 연못가에서 등불 띄우기(R23).
import { POND } from './village-layout.js';

const RIPPLE_MARGIN = 1.2; // 연못 가장자리에서 이만큼 바깥까지 눌러도 물결이 난다
const SHORE_MARGIN = 3.5;  // 연못가: 가장자리에서 이 안쪽에 있을 때 등불 버튼이 보인다

export const LANTERN_LIFE = 9;   // 등불이 떠 있는 시간(초)
export const MAX_LANTERNS = 5;   // 한 번에 떠 있을 수 있는 등불 수(많이 눌러도 화면이 무거워지지 않게)
const RISE = 7.5;                // 사라질 때까지 떠오르는 높이
const FADE_IN = 1.2;
const FADE_OUT = 2.5;

const distance = (point) => Math.hypot(point.x - POND.x, point.z - POND.z);

export const isNearPond = (point) => distance(point) <= POND.radius + RIPPLE_MARGIN;
export const isAtShore = (point) => distance(point) <= POND.radius + SHORE_MARGIN;

// 등불 모양: t초 지났을 때 높이·좌우 흔들림·밝기(0~1). 수명이 지나면 밝기 0.
export function lanternState(seconds) {
  const t = Math.max(0, seconds);
  if (t >= LANTERN_LIFE) return { height: RISE, sway: 0, opacity: 0 };
  const rise = t / LANTERN_LIFE;
  const opacity = Math.min(1, t / FADE_IN, (LANTERN_LIFE - t) / FADE_OUT);
  return { height: RISE * rise * (2 - rise), sway: Math.sin(t * 1.3) * 0.35, opacity }; // 처음엔 빨리, 갈수록 천천히 오른다
}
