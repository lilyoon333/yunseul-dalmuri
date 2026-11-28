// 나무 벤치 6개. 앉는 판, 등받이, 다리를 부품별로 한 번에 그린다. 앞(+z)이 바라보는 쪽이다.
import * as THREE from '../../vendor/three/three.module.js';
import { BENCHES } from '../village-layout.js';
import { lowpoly, makeInstanced, placeAround } from './instancing.js';

const WOOD = 0x9c7550;

export function addBenches(scene) {
  const at = (offset) => BENCHES.map((bench) => placeAround(bench, offset));
  const legs = BENCHES.flatMap((bench) => [-0.8, 0.8].map((x) => placeAround(bench, { x, y: 0.25, z: 0 })));
  scene.add(
    makeInstanced(new THREE.BoxGeometry(1.9, 0.12, 0.56), lowpoly(WOOD), at({ x: 0, y: 0.5, z: 0 })),
    makeInstanced(new THREE.BoxGeometry(1.9, 0.46, 0.09), lowpoly(0x8a6643), at({ x: 0, y: 0.86, z: -0.26 })),
    makeInstanced(new THREE.BoxGeometry(0.1, 0.5, 0.5), lowpoly(0x7a5a3c), legs),
  );
}
