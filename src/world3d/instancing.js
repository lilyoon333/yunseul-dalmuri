// 같은 모양을 여러 개 놓을 때 한 번에 그린다(그리기 횟수를 줄여 폰 부담을 낮춘다).
import * as THREE from '../../vendor/three/three.module.js';

const dummy = new THREE.Object3D();
const tint = new THREE.Color();

// 가벼운 각진(저폴리) 느낌의 재질
export function lowpoly(color = 0xffffff, extra = {}) {
  return new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });
}

// items: { x, y, z, turn(좌우 돌림), tilt(기울임), scale(숫자 또는 [x, y, z]), color }
export function makeInstanced(geometry, material, items) {
  const mesh = new THREE.InstancedMesh(geometry, material, items.length);
  items.forEach((item, index) => {
    dummy.position.set(item.x, item.y ?? 0, item.z);
    dummy.rotation.set(item.tilt ?? 0, item.turn ?? 0, 0);
    const scale = item.scale ?? 1;
    if (Array.isArray(scale)) dummy.scale.set(...scale);
    else dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
    if (item.color !== undefined) mesh.setColorAt(index, tint.set(item.color));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.frustumCulled = false; // 작은 마을이라 가려내는 계산이 더 비싸다
  return mesh;
}

// 물체 기준 위치(offset)를 물체가 바라보는 방향(turn)만큼 돌려서 마을 위치로 바꾼다.
export function placeAround(item, offset) {
  const cos = Math.cos(item.facing);
  const sin = Math.sin(item.facing);
  return {
    x: item.x + offset.x * cos + offset.z * sin,
    y: offset.y,
    z: item.z - offset.x * sin + offset.z * cos,
    turn: item.facing,
  };
}
