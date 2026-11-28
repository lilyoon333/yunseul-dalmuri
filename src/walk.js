// 걷기 계산(화면과 무관). 눌린 곳까지 장애물을 피해 가는 길을 찾고, 그 길을 따라 한 걸음씩 간다.
// 마을 바닥을 0.5칸 격자로 나눠 "동물이 설 수 있는 칸"만 이어서 길을 찾는다(A* 길 찾기).
export const BODY_RADIUS = 0.35;
export const WALK_SPEED = 2.6; // 초당 칸. 마을 끝에서 끝까지 약 18초(spec Q17: 약 20초)
export const RUN_SPEED = 4.6;  // 뛸 때: 마을 끝에서 끝까지 약 10초. 한 장면(0.1초)에 0.46칸이라 작은 장애물도 뛰어넘지 못한다

export const moveSpeed = (running) => (running ? RUN_SPEED : WALK_SPEED);

const CELL = 0.5;
const SIDE_STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIAGONAL_STEPS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

// 작은 우선순위 줄(가장 가까워 보이는 칸부터 꺼낸다)
function createHeap() {
  const items = [];
  const swap = (a, b) => { [items[a], items[b]] = [items[b], items[a]]; };
  return {
    get size() { return items.length; },
    push(score, value) {
      items.push([score, value]);
      let i = items.length - 1;
      while (i > 0 && items[(i - 1) >> 1][0] > items[i][0]) { swap(i, (i - 1) >> 1); i = (i - 1) >> 1; }
    },
    pop() {
      const top = items[0];
      const last = items.pop();
      if (items.length) {
        items[0] = last;
        let i = 0;
        for (;;) {
          const left = i * 2 + 1;
          const right = left + 1;
          let smallest = i;
          if (left < items.length && items[left][0] < items[smallest][0]) smallest = left;
          if (right < items.length && items[right][0] < items[smallest][0]) smallest = right;
          if (smallest === i) break;
          swap(i, smallest);
          i = smallest;
        }
      }
      return top[1];
    },
  };
}

export function createNavigator(obstacles, { walkRadius, bodyRadius }) {
  const origin = -walkRadius;
  const size = Math.ceil((walkRadius * 2) / CELL) + 1;
  const blocked = new Uint8Array(size * size);

  const toCell = (value) => Math.round((value - origin) / CELL);
  const center = (index) => origin + index * CELL;
  const inside = (ix, iz) => ix >= 0 && iz >= 0 && ix < size && iz < size;
  const isFree = (ix, iz) => inside(ix, iz) && !blocked[iz * size + ix];

  for (let iz = 0; iz < size; iz += 1) {
    for (let ix = 0; ix < size; ix += 1) {
      const x = center(ix);
      const z = center(iz);
      const outside = Math.hypot(x, z) > walkRadius - bodyRadius;
      // 칸 한가운데만 보지 않도록 칸 반 크기만큼 더 넉넉하게 비운다
      const hit = obstacles.some((o) => Math.hypot(x - o.x, z - o.z) < o.r + bodyRadius + CELL / 2);
      blocked[iz * size + ix] = outside || hit ? 1 : 0;
    }
  }

  function clampToArea(point) {
    const limit = walkRadius - bodyRadius;
    const distance = Math.hypot(point.x, point.z);
    if (distance <= limit) return point;
    return { x: (point.x / distance) * limit, z: (point.z / distance) * limit };
  }

  // 눌린 곳이 막혀 있으면 가장 가까운 설 수 있는 칸으로
  function nearestFreeCell(point) {
    const cx = toCell(point.x);
    const cz = toCell(point.z);
    let best = null;
    let bestDistance = Infinity;
    for (let ring = 0; ring <= 40 && (best === null || ring * CELL <= bestDistance + CELL); ring += 1) {
      for (let dz = -ring; dz <= ring; dz += 1) {
        for (let dx = -ring; dx <= ring; dx += 1) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== ring || !isFree(cx + dx, cz + dz)) continue;
          const distance = Math.hypot(center(cx + dx) - point.x, center(cz + dz) - point.z);
          if (distance < bestDistance) { best = { ix: cx + dx, iz: cz + dz }; bestDistance = distance; }
        }
      }
    }
    return best;
  }

  function lineIsClear(from, to) {
    const length = Math.hypot(to.x - from.x, to.z - from.z);
    const steps = Math.ceil(length / 0.2);
    for (let i = 1; i <= steps; i += 1) {
      const t = i / steps;
      if (!isFree(toCell(from.x + (to.x - from.x) * t), toCell(from.z + (to.z - from.z) * t))) return false;
    }
    return true;
  }

  function findCells(start, goal) {
    const total = size * size;
    const cost = new Float32Array(total).fill(Infinity);
    const parent = new Int32Array(total).fill(-1);
    const done = new Uint8Array(total);
    const heap = createHeap();
    const startIndex = start.iz * size + start.ix;
    const goalIndex = goal.iz * size + goal.ix;
    const guess = (index) => {
      const dx = Math.abs((index % size) - goal.ix);
      const dz = Math.abs(Math.floor(index / size) - goal.iz);
      return dx + dz - 0.586 * Math.min(dx, dz);
    };
    cost[startIndex] = 0;
    heap.push(guess(startIndex), startIndex);
    while (heap.size) {
      const index = heap.pop();
      if (done[index]) continue;
      done[index] = 1;
      if (index === goalIndex) break;
      const ix = index % size;
      const iz = Math.floor(index / size);
      const visit = (dx, dz, step) => {
        if (!isFree(ix + dx, iz + dz)) return;
        if (step > 1 && (!isFree(ix + dx, iz) || !isFree(ix, iz + dz))) return; // 모서리를 비스듬히 스치지 않는다
        const next = (iz + dz) * size + ix + dx;
        if (cost[index] + step < cost[next]) {
          cost[next] = cost[index] + step;
          parent[next] = index;
          heap.push(cost[next] + guess(next), next);
        }
      };
      SIDE_STEPS.forEach(([dx, dz]) => visit(dx, dz, 1));
      DIAGONAL_STEPS.forEach(([dx, dz]) => visit(dx, dz, Math.SQRT2));
    }
    if (parent[goalIndex] === -1 && goalIndex !== startIndex) return null;
    const cells = [];
    for (let index = goalIndex; index !== -1; index = parent[index]) cells.push({ x: center(index % size), z: center(Math.floor(index / size)) });
    return cells.reverse();
  }

  // 꺾이는 점 중 불필요한 것을 건너뛰어 곧게 이어 준다
  function straighten(points) {
    const result = [];
    let from = 0;
    while (from < points.length - 1) {
      let to = from + 1;
      for (let j = points.length - 1; j > from + 1; j -= 1) {
        if (lineIsClear(points[from], points[j])) { to = j; break; }
      }
      result.push(points[to]);
      from = to;
    }
    return result;
  }

  function plan(start, goal) {
    const wanted = clampToArea(goal);
    const startCell = nearestFreeCell(start);
    const goalCell = nearestFreeCell(wanted);
    if (!startCell || !goalCell) return { goal: start, waypoints: [] };
    const exact = isFree(toCell(wanted.x), toCell(wanted.z)) ? wanted : { x: center(goalCell.ix), z: center(goalCell.iz) };
    if (Math.hypot(exact.x - start.x, exact.z - start.z) < 0.05) return { goal: exact, waypoints: [] };
    const cells = findCells(startCell, goalCell);
    if (!cells) return { goal: start, waypoints: [] };
    return { goal: exact, waypoints: straighten([start, ...cells, exact]) };
  }

  return { plan };
}

// 길(waypoints)을 따라 distance만큼 간다. heading은 가는 방향(+z가 0, +x가 π/2).
export function stepAlong(position, waypoints, distance, heading = 0) {
  let current = { x: position.x, z: position.z };
  let left = distance;
  let facing = heading;
  const remaining = [...waypoints];
  while (left > 0 && remaining.length) {
    const next = remaining[0];
    const dx = next.x - current.x;
    const dz = next.z - current.z;
    const length = Math.hypot(dx, dz);
    if (length > 1e-9) facing = Math.atan2(dx, dz);
    if (length <= left) {
      current = { x: next.x, z: next.z };
      left -= length;
      remaining.shift();
    } else {
      current = { x: current.x + (dx / length) * left, z: current.z + (dz / length) * left };
      left = 0;
    }
  }
  return { position: current, waypoints: remaining, heading: facing, arrived: remaining.length === 0 };
}
