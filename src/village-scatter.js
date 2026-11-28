// 나무·꽃·풀·돌 배치. 씨앗이 같아서 누가 열어도 같은 마을이다. 시설·길·광장·연못과 겹치지 않게 뽑는다.
import { seededRandom } from './random.js';
import { distanceToPolyline } from './geo2d.js';
import { VILLAGE, PLAZA, POND, PATHS, PATH_WIDTH, LANTERNS, MEETING, fixedObstacles, keepClearCircles } from './village-layout.js';

const FLOWER_COLORS = [0xf4a6c0, 0xfff0a8, 0xffffff, 0xc7a6ff, 0xffb86b];
const clearOf = (x, z, circles, extra) => circles.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + extra);
const onPath = (x, z, margin) => PATHS.some((path) => distanceToPolyline({ x, z }, path) < PATH_WIDTH / 2 + margin);
const onPlaza = (x, z, margin) => Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.radius + margin;
const lanternCircles = () => LANTERNS.map((l) => ({ x: l.x, z: l.z, r: 0.3 }));

export function buildTrees() {
  const random = seededRandom(11);
  const blockers = [...fixedObstacles(), ...keepClearCircles(), ...lanternCircles()];
  const trees = [];
  for (let attempt = 0; attempt < 8000 && trees.length < 52; attempt += 1) {
    const angle = random() * Math.PI * 2;
    const distance = 8 + random() * 14.5;
    const scale = 0.85 + random() * 0.6;
    const tree = { x: Math.cos(angle) * distance, z: Math.sin(angle) * distance, r: 0.55 * scale, scale };
    const kindRoll = random();
    const inside = Math.hypot(tree.x, tree.z) + tree.r <= VILLAGE.walkRadius;
    const free = clearOf(tree.x, tree.z, blockers, tree.r + 0.4)
      && !onPath(tree.x, tree.z, tree.r + 0.4) && !onPlaza(tree.x, tree.z, tree.r + 1)
      && Math.hypot(tree.x - VILLAGE.spawn.x, tree.z - VILLAGE.spawn.z) > 2.5;
    const spaced = trees.every((other) => Math.hypot(tree.x - other.x, tree.z - other.z) >= tree.r + other.r + 1.2);
    if (inside && free && spaced) {
      trees.push({ ...tree, kind: kindRoll < 0.5 ? 'round' : kindRoll < 0.75 ? 'pine' : 'blossom', turn: random() * Math.PI * 2 });
    }
  }
  return trees;
}

// 길·광장·연못·시설 위를 피해서, 연못가·길가·광장 둘레에 무리 지어 핀다.
function scatter(seed, count, spots, spread, jitterCount) {
  const random = seededRandom(seed);
  const blocked = fixedObstacles();
  const points = [];
  for (let attempt = 0; attempt < count * 40 && points.length < count; attempt += 1) {
    const spot = spots[Math.floor(random() * spots.length)];
    const point = {
      x: spot.x + (random() - 0.5) * 2 * spread,
      z: spot.z + (random() - 0.5) * 2 * spread,
      turn: random() * Math.PI * 2,
      size: 0.8 + random() * 0.5,
      color: FLOWER_COLORS[Math.floor(random() * FLOWER_COLORS.length)],
    };
    const inPond = Math.hypot(point.x - POND.x, point.z - POND.z) <= POND.radius + 0.4;
    const free = !inPond && !onPath(point.x, point.z, 0.3) && !onPlaza(point.x, point.z, 0.3)
      && blocked.every((o) => o.kind === 'pond' || Math.hypot(point.x - o.x, point.z - o.z) >= o.r * 0.7 + 0.3)
      && Math.hypot(point.x - MEETING.x, point.z - MEETING.z) >= MEETING.radius + 1.2 // 모임터 안쪽은 비워 둔다
      && Math.hypot(point.x, point.z) <= VILLAGE.walkRadius - 0.5;
    if (free) points.push(point);
  }
  void jitterCount;
  return points;
}

function ringSpots(center, radius, count) {
  return Array.from({ length: count }, (_, i) => ({
    x: center.x + Math.cos((i / count) * Math.PI * 2) * radius,
    z: center.z + Math.sin((i / count) * Math.PI * 2) * radius,
  }));
}

export function buildFlowers() {
  const spots = [...ringSpots(POND, POND.radius + 1.6, 14), ...ringSpots(PLAZA, PLAZA.radius + 1.8, 10), ...LANTERNS];
  return scatter(23, 170, spots, 1.5, 0);
}

export function buildGrass() {
  return scatter(31, 320, ringSpots({ x: 0, z: 0 }, 14, 18), 9, 0);
}

export function buildRocks() {
  const random = seededRandom(47);
  return Array.from({ length: 14 }, (_, i) => {
    const angle = (i / 14) * Math.PI * 2 + random() * 0.3;
    const distance = POND.radius + 0.1 + random() * 0.5;
    return { x: POND.x + Math.cos(angle) * distance, z: POND.z + Math.sin(angle) * distance, size: 0.3 + random() * 0.35, turn: random() * Math.PI };
  });
}
