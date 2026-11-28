// 마을 카메라 계산(화면과 무관). 목표 지점을 중심으로 돌고(yaw), 위아래로 기울고(pitch), 가까워지고 멀어진다(distance).
// 한계: 땅속이나 머리 위 바로 위로 가지 않고, 너무 멀어져 마을 밖 빈 곳이 보이지 않게 한다(spec R19).
// minPitch를 낮춰 하늘(달·별·별똥별)을 올려다볼 수 있게 한다.
export const LIMITS = { minPitch: 0.1, maxPitch: 1.25, minDistance: 6, maxDistance: 24 };

const DRAG_SPEED = 0.005; // 손가락 1px당 돌아가는 각도(라디안)

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const finiteOr = (value, fallback) => (Number.isFinite(value) ? value : fallback);

export function createRig() {
  return { yaw: 0.5, pitch: 0.22, distance: 15 }; // 낮게 비스듬히 봐서 하늘이 화면 위쪽 3분의 1쯤 보인다
}

// 오른쪽으로 끌면 yaw가 줄고, 아래로 끌면 카메라가 올라간다.
export function dragRig(rig, dx, dy) {
  return {
    ...rig,
    yaw: rig.yaw - finiteOr(dx, 0) * DRAG_SPEED,
    pitch: clamp(rig.pitch + finiteOr(dy, 0) * DRAG_SPEED, LIMITS.minPitch, LIMITS.maxPitch),
  };
}

export function zoomRig(rig, factor) {
  if (!Number.isFinite(factor) || factor <= 0) return rig;
  return { ...rig, distance: clamp(rig.distance * factor, LIMITS.minDistance, LIMITS.maxDistance) };
}

// 두 손가락 사이가 벌어지면(now > before) 가까워지도록 1보다 작은 값을 돌려준다.
export function pinchFactor(before, now) {
  if (!(before > 0) || !(now > 0)) return 1;
  return before / now;
}

export function cameraPosition(rig, target) {
  const flat = rig.distance * Math.cos(rig.pitch);
  return {
    x: target.x + flat * Math.sin(rig.yaw),
    y: target.y + rig.distance * Math.sin(rig.pitch),
    z: target.z + flat * Math.cos(rig.yaw),
  };
}

// 쉬는 동안: 보던 방향은 그대로 두고 내 동물 가까이로 다가온다(이미 가까우면 그대로).
export function closeUp(rig) {
  return {
    ...rig,
    distance: Math.min(rig.distance, 8),
    pitch: Math.min(rig.pitch, 0.6), // 너무 위에서 내려다보지 않게(낮게 올려다보는 건 그대로)
  };
}

// 지금 카메라(from)를 목표(to) 쪽으로 ratio(0~1)만큼 옮긴다. 손가락을 움직인 만큼 부드럽게 따라오게 한다.
export function approachRig(from, to, ratio) {
  const mix = (a, b) => a + (b - a) * ratio;
  return { yaw: mix(from.yaw, to.yaw), pitch: mix(from.pitch, to.pitch), distance: mix(from.distance, to.distance) };
}

// 서서히 따라오는 정도(0~1). 움직임 줄이기를 켠 사람에게는 바로 따라오게 한다(AC11).
export function easeFactor(reducedMotion) {
  return reducedMotion ? 1 : 0.18;
}
