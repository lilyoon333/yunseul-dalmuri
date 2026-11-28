// 나무 세 가지: 둥근 나무, 소나무, 꽃나무(분홍). 종류별로 한 번에 그린다.
import * as THREE from '../../vendor/three/three.module.js';
import { buildTrees } from '../village-scatter.js';
import { lowpoly, makeInstanced } from './instancing.js';

const ROUND = [0x3f7d5a, 0x4d8f62, 0x356b52];
const PINE = [0x2f6a58, 0x2a5f4f];
const BLOSSOM = [0xf2a7c3, 0xf7bfd3, 0xe892b4];
const pick = (colors, tree) => colors[Math.floor(tree.turn * 7) % colors.length];

export function addTrees(scene) {
  const trees = buildTrees();
  const of = (kind) => trees.filter((tree) => tree.kind === kind);

  const trunks = trees.map((tree) => ({ x: tree.x, y: 0.7 * tree.scale, z: tree.z, turn: tree.turn, scale: tree.scale }));
  const rounds = of('round').map((tree) => ({ x: tree.x, y: 1.9 * tree.scale, z: tree.z, turn: tree.turn, scale: [1.25 * tree.scale, 1.05 * tree.scale, 1.25 * tree.scale], color: pick(ROUND, tree) }));
  const blossoms = of('blossom').map((tree) => ({ x: tree.x, y: 1.95 * tree.scale, z: tree.z, turn: tree.turn, scale: [1.3 * tree.scale, 1.0 * tree.scale, 1.3 * tree.scale], color: pick(BLOSSOM, tree) }));
  const pines = of('pine').flatMap((tree) => [
    { x: tree.x, y: 1.7 * tree.scale, z: tree.z, turn: tree.turn, scale: [1.1 * tree.scale, 1.1 * tree.scale, 1.1 * tree.scale], color: pick(PINE, tree) },
    { x: tree.x, y: 2.9 * tree.scale, z: tree.z, turn: tree.turn, scale: [0.75 * tree.scale, 0.9 * tree.scale, 0.75 * tree.scale], color: pick(PINE, tree) },
  ]);

  scene.add(
    makeInstanced(new THREE.CylinderGeometry(0.13, 0.2, 1.4, 6), lowpoly(0x6b4a32), trunks),
    makeInstanced(new THREE.IcosahedronGeometry(1, 0), lowpoly(), rounds),
    // 푸른 달빛 때문에 분홍이 보라로 보이지 않게, 꽃나무는 따뜻한 빛을 살짝 스스로 낸다.
    makeInstanced(new THREE.IcosahedronGeometry(1, 0), lowpoly(0xffffff, { emissive: 0x6a2a40 }), blossoms),
    makeInstanced(new THREE.ConeGeometry(1, 2.2, 7), lowpoly(), pines),
  );
}
