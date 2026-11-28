// 키보드로 걸을 때의 부딪힘 계산(화면과 무관). 가려는 만큼 가다가 장애물에 닿으면 그 둘레를 따라 미끄러지고,
// 마을 경계에서는 멈춘다. 장애물은 원(x, z, r)이고, 동물 몸 반지름(bodyRadius)만큼 더 비켜 간다.
const PASSES = 4; // 여러 장애물 사이에서 서로 밀어내는 것을 안정시키려고 몇 번 반복한다
const EPSILON = 1e-6;

export function moveWithCollision(position, delta, obstacles, { walkRadius, bodyRadius }) {
  let x = position.x + delta.x;
  let z = position.z + delta.z;
  const edge = walkRadius - bodyRadius;

  for (let pass = 0; pass < PASSES; pass += 1) {
    let pushed = false;
    for (const obstacle of obstacles) {
      const dx = x - obstacle.x;
      const dz = z - obstacle.z;
      const distance = Math.hypot(dx, dz);
      const limit = obstacle.r + bodyRadius;
      if (distance < limit) {
        // 장애물 중심에서 바깥쪽으로 표면까지 밀어낸다(그러면 표면을 따라 미끄러지게 된다)
        x = distance > 1e-9 ? obstacle.x + (dx / distance) * limit : obstacle.x + limit;
        z = distance > 1e-9 ? obstacle.z + (dz / distance) * limit : obstacle.z;
        pushed = true;
      }
    }
    const fromCenter = Math.hypot(x, z);
    if (fromCenter > edge) {
      x *= edge / fromCenter;
      z *= edge / fromCenter;
      pushed = true;
    }
    if (!pushed) break;
  }

  // 좁은 틈에 끼어 끝내 겹친다면 움직이지 않는 편이 낫다
  const stuck = obstacles.some((o) => Math.hypot(x - o.x, z - o.z) < o.r + bodyRadius - EPSILON)
    || Math.hypot(x, z) > edge + EPSILON;
  return stuck ? { x: position.x, z: position.z } : { x, z };
}
