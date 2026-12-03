// 손에 쥐는 꽃다발: 크림빛 포장지에 하늘색 카네이션·델피늄, 버터색 장미, 노란 튤립,
// 하얀 거베라·리시안셔스를 담은 작은 꽃다발. 동물 그룹에 붙어 마을을 같이 걸어 다닌다.
// 조각이 많아 한 덩어리로 합쳐 그린 뒤 색만 입힌다(폰에서 그리기 부담을 줄인다).
import * as THREE from '../../vendor/three/three.module.js';
import { mergeParts } from './merge.js';

const CREAM = 0xf2e9d4;
const SKY = 0x9cc6e6;
const BLUE = 0x86b4dc;
const BUTTER = 0xf4e2a6;
const YELLOW = 0xf2ce59;
const WHITE = 0xfaf7ef;
const LEAF = 0x4f7d59;
const STEM = 0x5d8a5f;

const petal = new THREE.IcosahedronGeometry(1, 1);
const stemGeometry = new THREE.CylinderGeometry(0.008, 0.01, 0.5, 5);
const paperGeometry = new THREE.CylinderGeometry(0.3, 0.07, 0.5, 10, 1, true);
const leafGeometry = new THREE.IcosahedronGeometry(1, 0);

// 꽃 한 송이: 꽃잎 덩어리 + 가운데의 작은 꽃심 (x, y, z, 크기, 색)
const FLOWERS = [
  [0, 0.7, 0.03, 0.105, BUTTER], [-0.15, 0.62, 0.07, 0.09, SKY], [0.15, 0.64, 0.05, 0.095, WHITE],
  [-0.23, 0.54, 0.03, 0.075, BLUE], [0.25, 0.55, 0.0, 0.08, YELLOW], [0.02, 0.55, 0.16, 0.09, WHITE],
  [-0.08, 0.58, -0.09, 0.085, BUTTER], [0.1, 0.6, -0.1, 0.08, SKY], [0, 0.79, -0.02, 0.085, WHITE],
  [0.21, 0.71, 0.09, 0.07, BUTTER], [-0.19, 0.72, 0.1, 0.07, SKY], [0.27, 0.63, -0.05, 0.06, BLUE],
  [-0.27, 0.61, -0.03, 0.06, WHITE], [0.07, 0.74, 0.12, 0.06, YELLOW], [-0.05, 0.5, 0.18, 0.07, WHITE],
];

const LEAVES = [[-0.28, 0.45, 0.02, 0.6], [0.3, 0.46, 0.0, -0.5], [0.05, 0.42, 0.2, 0.1], [-0.1, 0.44, -0.12, 1.2], [0.18, 0.42, -0.14, -1.0]];

function bouquetParts() {
  const parts = [
    { geometry: paperGeometry, color: CREAM, position: [0, 0.2, 0] },
    { geometry: paperGeometry, color: 0xe8dfc6, position: [0.03, 0.18, 0.02], scale: [0.94, 0.9, 0.94], rotation: [0, 0, 0.12] },
  ];
  // 줄기 다발
  [-0.12, 0.02, 0.13].forEach((x, index) => {
    parts.push({ geometry: stemGeometry, color: STEM, position: [x, 0.2, index * 0.02], rotation: [0, 0, (index - 1) * 0.12] });
  });
  // 꽃들
  FLOWERS.forEach(([x, y, z, size, color], index) => {
    parts.push({
      geometry: petal, color, position: [x, y, z], scale: [size, size * 0.82, size],
      rotation: [index * 0.7, index * 1.3, index * 0.4],
    });
    if (color === WHITE || color === BUTTER) { // 흰 거베라·장미의 가운데 꽃심
      parts.push({
        geometry: petal, color: color === WHITE ? 0xd9cf9a : 0xe6b95c,
        position: [x, y + size * 0.55, z + size * 0.2], scale: size * 0.32,
      });
    }
  });
  // 잎사귀
  LEAVES.forEach(([x, y, z, turn]) => {
    parts.push({ geometry: leafGeometry, color: LEAF, position: [x, y, z], scale: [0.14, 0.035, 0.075], rotation: [0.3, turn, 0.5] });
  });
  return parts;
}

const merged = mergeParts(bouquetParts());
const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true });

export function createBouquet() {
  const group = new THREE.Group();
  group.position.set(-0.46, 0.68, 0.3); // 왼쪽 앞발 옆(음료는 오른쪽에 든다)
  group.rotation.set(-0.12, 0.35, 0.24);
  group.visible = false;
  group.add(new THREE.Mesh(merged, material));

  let shown = 0; // 0(없음)~1(보임): 들고 내려놓을 때 살짝 커지고 작아진다
  let wanted = false;
  const baseTilt = group.rotation.z;

  function set(on) {
    wanted = Boolean(on);
    if (wanted) group.visible = true;
    return wanted;
  }

  return {
    group,
    set,
    get: () => wanted,
    update(seconds, reducedMotion) {
      const target = wanted ? 1 : 0;
      if (shown !== target) {
        shown += (target - shown) * (reducedMotion ? 1 : 0.22);
        if (Math.abs(target - shown) < 0.02) shown = target;
        group.visible = shown > 0.02;
        group.scale.setScalar(0.7 + shown * 0.3);
      }
      if (!group.visible) return;
      // 들고 있을 때 아주 살짝 흔들린다
      if (!reducedMotion) group.rotation.z = baseTilt + Math.sin(seconds * 1.25) * 0.025;
    },
  };
}
