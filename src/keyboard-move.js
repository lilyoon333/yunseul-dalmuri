// 키보드로 걷기 계산(화면과 무관). 위쪽 키는 "화면에서 앞쪽", 오른쪽 키는 "화면에서 오른쪽"으로 걷는다.
// 카메라를 돌려도 위쪽 키는 늘 화면 위쪽으로 가서 헷갈리지 않는다.

// [앞으로, 오른쪽으로]. 키 이름은 글자판 종류(한글·영어)와 상관없는 물리 키 이름(code)을 쓴다.
const KEY_AXES = {
  ArrowUp: [1, 0], KeyW: [1, 0],
  ArrowDown: [-1, 0], KeyS: [-1, 0],
  ArrowLeft: [0, -1], KeyA: [0, -1],
  ArrowRight: [0, 1], KeyD: [0, 1],
};

export const isMoveKey = (code) => Object.hasOwn(KEY_AXES, code);
export const isRunKey = (code) => code === 'ShiftLeft' || code === 'ShiftRight'; // 누르고 있는 동안 뛴다
export const isJumpKey = (code) => code === 'Space';                              // 한 번 누를 때마다 점프

// 눌린 키들(code 모음)을 {forward, right}로. 반대쪽 키는 서로 지우고, 비스듬히 가도 속도가 같게 길이를 1로 맞춘다.
export function axisFromKeys(pressed) {
  let forward = 0;
  let right = 0;
  for (const code of pressed) {
    const axis = KEY_AXES[code];
    if (axis) {
      forward += axis[0];
      right += axis[1];
    }
  }
  const length = Math.hypot(forward, right);
  return length === 0 ? { forward: 0, right: 0 } : { forward: forward / length, right: right / length };
}

// 카메라 좌우 방향(yaw)을 반영한 바닥 위 방향 {x, z}. 카메라는 목표에서 (sin yaw, cos yaw) 쪽에 있어서
// 앞은 -(sin yaw, cos yaw), 오른쪽은 (cos yaw, -sin yaw)이다.
export function worldDirection(axis, yaw) {
  const x = -Math.sin(yaw) * axis.forward + Math.cos(yaw) * axis.right;
  const z = -Math.cos(yaw) * axis.forward - Math.sin(yaw) * axis.right;
  const length = Math.hypot(x, z);
  return length < 1e-9 ? { x: 0, z: 0 } : { x: x / length, z: z / length };
}
