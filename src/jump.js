// 점프 계산(화면과 무관). 위로 솟는 속도에서 시작해 중력으로 느려지다가 내려와 땅에 닿는다.
export const GRAVITY = 18;
export const JUMP_SPEED = 6.2; // 정점 높이 = 속도² / (2 × 중력) ≈ 1.07칸

const MAX_STEP = 1 / 30; // 시간이 한꺼번에 많이 흘러도 잘게 나눠 계산해서 땅속으로 파고들지 않게 한다

export const grounded = () => ({ height: 0, velocity: 0 });
export const isAirborne = (state) => state.height > 0 || state.velocity > 0;

// 땅에 있을 때만 점프를 시작한다(공중에서 다시 뛰는 두 번 뛰기는 없다).
export function startJump(state) {
  return isAirborne(state) ? state : { height: 0, velocity: JUMP_SPEED };
}

export function stepJump(state, deltaSeconds) {
  if (!isAirborne(state) || !(deltaSeconds > 0)) return state;
  let { height, velocity } = state;
  let left = deltaSeconds;
  while (left > 0) {
    const step = Math.min(left, MAX_STEP);
    velocity -= GRAVITY * step;
    height += velocity * step;
    left -= step;
    if (height <= 0) return grounded();
  }
  return { height, velocity };
}
