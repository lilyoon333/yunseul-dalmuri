// 마을 가장자리 나무 울타리. 입구 길이 지나가는 남쪽(+z)은 열어 둔다.
import * as THREE from '../../vendor/three/three.module.js';
import { lowpoly, makeInstanced } from './instancing.js';

const FENCE_RADIUS = 24.2;
const SPACING = 2.3;
const GATE_ANGLE = Math.PI / 2; // +z 방향
const GATE_HALF_WIDTH = 0.17;   // 라디안. 약 4칸 넓이

function postPoints() {
  const count = Math.floor((Math.PI * 2 * FENCE_RADIUS) / SPACING);
  const points = [];
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2;
    const gap = Math.abs(Math.atan2(Math.sin(angle - GATE_ANGLE), Math.cos(angle - GATE_ANGLE)));
    points.push({ x: Math.cos(angle) * FENCE_RADIUS, z: Math.sin(angle) * FENCE_RADIUS, inGate: gap < GATE_HALF_WIDTH });
  }
  return points;
}

export function addFence(scene) {
  const points = postPoints();
  const posts = points.filter((p) => !p.inGate).map((p) => ({ x: p.x, y: 0.47, z: p.z }));
  const rails = [];
  points.forEach((from, i) => {
    const to = points[(i + 1) % points.length];
    if (from.inGate || to.inGate) return;
    const length = Math.hypot(to.x - from.x, to.z - from.z);
    const turn = Math.atan2(to.x - from.x, to.z - from.z);
    for (const y of [0.35, 0.72]) rails.push({ x: (from.x + to.x) / 2, y, z: (from.z + to.z) / 2, turn, scale: [1, 1, length] });
  });
  scene.add(
    makeInstanced(new THREE.BoxGeometry(0.14, 0.95, 0.14), lowpoly(0x8a6a4f), posts),
    makeInstanced(new THREE.BoxGeometry(0.07, 0.07, 1), lowpoly(0x9a7a5c), rails),
  );
}
