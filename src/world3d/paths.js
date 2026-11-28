// 광장과 길. 땅 바로 위에 얇게 깔아 돌길처럼 보이게 한다.
import * as THREE from '../../vendor/three/three.module.js';
import { PLAZA, PATHS, PATH_WIDTH } from '../village-layout.js';
import { lowpoly, makeInstanced } from './instancing.js';

const STONE = 0x7a868e;
const flat = (geometry) => geometry.rotateX(-Math.PI / 2);

function plaza() {
  const group = new THREE.Group();
  const base = new THREE.Mesh(flat(new THREE.CircleGeometry(PLAZA.radius, 40)), lowpoly(STONE));
  const ring = new THREE.Mesh(flat(new THREE.RingGeometry(1.5, 1.9, 40)), lowpoly(0x58646d));
  const core = new THREE.Mesh(flat(new THREE.CircleGeometry(1.2, 32)), lowpoly(0x93a0a8));
  base.position.y = 0.02;
  ring.position.y = 0.03;
  core.position.y = 0.035;
  group.add(base, ring, core);
  return group;
}

// 길은 선분마다 긴 판 하나, 꺾이는 곳마다 둥근 판 하나로 이어 붙인다.
function ribbons() {
  const segments = [];
  const joints = [];
  PATHS.forEach((path) => {
    path.forEach((point) => joints.push({ x: point.x, y: 0.016, z: point.z, scale: PATH_WIDTH / 2 }));
    for (let i = 1; i < path.length; i += 1) {
      const [from, to] = [path[i - 1], path[i]];
      const length = Math.hypot(to.x - from.x, to.z - from.z);
      segments.push({
        x: (from.x + to.x) / 2, y: 0.015, z: (from.z + to.z) / 2,
        turn: Math.atan2(to.x - from.x, to.z - from.z), scale: [PATH_WIDTH, 1, length],
      });
    }
  });
  const slab = makeInstanced(flat(new THREE.PlaneGeometry(1, 1)).rotateY(Math.PI / 2), lowpoly(0x6c7880), segments);
  const dots = makeInstanced(flat(new THREE.CircleGeometry(1, 20)), lowpoly(0x6c7880), joints);
  return [slab, dots];
}

export function addPaths(scene) {
  scene.add(plaza(), ...ribbons());
}
