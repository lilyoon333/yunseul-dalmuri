// 마을 땅. 가운데 둥근 풀밭과 그 바깥의 어두운 땅(마을 가장자리가 끊겨 보이지 않게).
import * as THREE from '../../vendor/three/three.module.js';

export const VILLAGE_RADIUS = 26;

function disc(radius, color, y) {
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 64),
    new THREE.MeshLambertMaterial({ color }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  return mesh;
}

export function addGround(scene) {
  scene.add(disc(160, 0x0f1c33, -0.04), disc(VILLAGE_RADIUS, 0x3a6b57, 0));
}
