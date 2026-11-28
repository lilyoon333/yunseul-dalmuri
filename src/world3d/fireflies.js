// 반딧불이: 연못과 꽃밭 위를 천천히 떠다니는 작은 빛. 움직임 줄이기에서는 제자리에서 깜빡이기만 한다.
import * as THREE from '../../vendor/three/three.module.js';
import { POND, PLAZA } from '../village-layout.js';
import { seededRandom } from '../random.js';

const COUNT = 36;

export function addFireflies(scene) {
  const random = seededRandom(61);
  const home = Array.from({ length: COUNT }, () => {
    const center = random() < 0.6 ? POND : PLAZA;
    const angle = random() * Math.PI * 2;
    const distance = 2 + random() * 9;
    return { x: center.x + Math.cos(angle) * distance, y: 0.8 + random() * 1.6, z: center.z + Math.sin(angle) * distance, phase: random() * 6.28 };
  });
  const positions = new Float32Array(COUNT * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({ color: 0xf8e08a, size: 4.5, sizeAttenuation: false, transparent: true, opacity: 0.9, depthWrite: false });
  scene.add(new THREE.Points(geometry, material));

  return {
    update(seconds, reducedMotion) {
      home.forEach((spot, i) => {
        const drift = reducedMotion ? 0 : 1;
        positions.set([
          spot.x + Math.sin(seconds * 0.4 + spot.phase) * 0.8 * drift,
          spot.y + Math.sin(seconds * 0.7 + spot.phase * 2) * 0.35 * drift,
          spot.z + Math.cos(seconds * 0.35 + spot.phase) * 0.8 * drift,
        ], i * 3);
      });
      geometry.attributes.position.needsUpdate = true;
      material.opacity = 0.55 + 0.4 * Math.sin(seconds * 1.6);
    },
  };
}
