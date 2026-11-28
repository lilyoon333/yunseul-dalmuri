// 도형 여러 개를 색을 입혀 한 덩어리로 합친다. 동물 한 마리를 한 번에 그리게 해서, 여러 마리가 있어도 부담이 적다.
import * as THREE from '../../vendor/three/three.module.js';

const position = new THREE.Vector3();
const scale = new THREE.Vector3();
const rotation = new THREE.Quaternion();
const euler = new THREE.Euler();
const matrix = new THREE.Matrix4();
const tint = new THREE.Color();

// parts: { geometry, color, position: [x,y,z], scale: [x,y,z] 또는 숫자, rotation: [x,y,z] }
export function mergeParts(parts) {
  const positions = [];
  const normals = [];
  const colors = [];
  for (const part of parts) {
    const geometry = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
    const size = Array.isArray(part.scale) ? part.scale : [part.scale ?? 1, part.scale ?? 1, part.scale ?? 1];
    rotation.setFromEuler(euler.set(...(part.rotation ?? [0, 0, 0])));
    matrix.compose(position.set(...part.position), rotation, scale.set(...size));
    geometry.applyMatrix4(matrix);
    tint.set(part.color);
    const source = geometry.attributes.position.array;
    positions.push(...source);
    normals.push(...geometry.attributes.normal.array);
    for (let i = 0; i < source.length / 3; i += 1) colors.push(tint.r, tint.g, tint.b);
    geometry.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(normals), 3));
  merged.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colors), 3));
  return merged;
}
