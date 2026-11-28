// 숨쉬기 안내 계산. spec R3: 4초 들이쉬고 6초 내쉬는 박자를 반복한다.
export const INHALE_MS = 4000;
export const EXHALE_MS = 6000;
const CYCLE_MS = INHALE_MS + EXHALE_MS;

// 부드럽게 시작하고 부드럽게 멈추는 곡선(0 → 1).
const easeUp = (progress) => (1 - Math.cos(Math.PI * progress)) / 2;

export function breathAt(elapsedMs) {
  const safe = Number.isFinite(elapsedMs) && elapsedMs > 0 ? elapsedMs : 0;
  const inCycle = safe % CYCLE_MS;
  if (inCycle < INHALE_MS) {
    return { phase: 'inhale', label: '들이쉬어요', scale: easeUp(inCycle / INHALE_MS) };
  }
  const progress = (inCycle - INHALE_MS) / EXHALE_MS;
  return { phase: 'exhale', label: '내쉬어요', scale: 1 - easeUp(progress) };
}

// 원의 실제 크기 배율. 움직임 줄이기를 켠 사람에게는 크기 변화를 5% 이하로 줄인다(AC11).
export function circleScale(scale, reducedMotion) {
  return reducedMotion ? 0.96 + 0.04 * scale : 0.6 + 0.4 * scale;
}
