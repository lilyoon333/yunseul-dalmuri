// 꽃과 풀. 연못가·길가·광장 둘레에 무리 지어 핀다.
import * as THREE from '../../vendor/three/three.module.js';
import { buildFlowers, buildGrass } from '../village-scatter.js';
import { lowpoly, makeInstanced } from './instancing.js';

const GREENS = [0x5aa070, 0x4b9066, 0x69b07a];

export function addFlowers(scene) {
  const flowers = buildFlowers();
  const grass = buildGrass().map((tuft) => ({
    x: tuft.x, y: 0.18 * tuft.size, z: tuft.z, turn: tuft.turn, tilt: (tuft.size - 1) * 0.5, scale: tuft.size,
    color: GREENS[Math.floor(tuft.turn * 5) % GREENS.length],
  }));
  const stems = flowers.map((flower) => ({ x: flower.x, y: 0.15 * flower.size, z: flower.z, scale: flower.size }));
  const heads = flowers.map((flower) => ({ x: flower.x, y: 0.32 * flower.size, z: flower.z, turn: flower.turn, scale: flower.size, color: flower.color }));

  scene.add(
    makeInstanced(new THREE.ConeGeometry(0.08, 0.4, 4), lowpoly(), grass),
    makeInstanced(new THREE.CylinderGeometry(0.015, 0.02, 0.3, 4), lowpoly(0x4f9a66), stems),
    makeInstanced(new THREE.IcosahedronGeometry(0.1, 0), lowpoly(), heads),
  );
}
