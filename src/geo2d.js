// 바닥 위(x, z) 거리 계산. 마을 배치와 걷기에서 함께 쓴다.
export function distanceToSegment(point, from, to) {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const lengthSquared = dx * dx + dz * dz;
  const along = lengthSquared === 0 ? 0 : ((point.x - from.x) * dx + (point.z - from.z) * dz) / lengthSquared;
  const t = Math.min(1, Math.max(0, along));
  return Math.hypot(point.x - (from.x + t * dx), point.z - (from.z + t * dz));
}

export function distanceToPolyline(point, points) {
  let best = Infinity;
  for (let i = 1; i < points.length; i += 1) {
    best = Math.min(best, distanceToSegment(point, points[i - 1], points[i]));
  }
  return best;
}

// from에서 to를 바라보는 방향(앞이 +z인 물체를 y축으로 돌리는 각도)
export function facingTo(from, to) {
  return Math.atan2(to.x - from.x, to.z - from.z);
}
