// 풍경(바람에 흔들리는 장식): 기둥 끝에 금빛 막대들이 매달려 바람에 살랑인다. 종교 상징은 넣지 않는다.
import * as THREE from '../../vendor/three/three.module.js';
import { CHIME } from '../village-layout.js';
import { lowpoly } from './instancing.js';

const METAL = 0xe4c27a;

function dangling() {
  const group = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 12), lowpoly(0x8a6643));
  group.add(disc);
  [0.62, 0.8, 0.5, 0.72, 0.58].forEach((length, i, all) => {
    const angle = (i / all.length) * Math.PI * 2;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, length, 6), lowpoly(METAL, { emissive: 0x3a2c10 }));
    rod.position.set(Math.cos(angle) * 0.24, -length / 2 - 0.03, Math.sin(angle) * 0.24);
    group.add(rod);
  });
  const sail = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.5, 0.02), lowpoly(0xf3efe6));
  sail.position.set(0, -0.82, 0);
  group.add(sail);
  return group;
}

export function addChime(scene) {
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 2.7, 6), lowpoly(0x6f5238));
  post.position.set(CHIME.x, 1.35, CHIME.z);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.07, 0.07), lowpoly(0x6f5238));
  arm.position.set(CHIME.x + 0.5, 2.68, CHIME.z);
  const hanging = dangling();
  hanging.position.set(CHIME.x + 1.0, 2.62, CHIME.z);
  scene.add(post, arm, hanging);

  let rungAt = -Infinity;
  let now = 0;

  return {
    // 눌렀을 때 크게 흔들리고 2초쯤에 걸쳐 잦아든다
    ring() { rungAt = now; },
    update(seconds, reducedMotion) {
      now = seconds;
      const swing = reducedMotion ? 0 : 0.45 * Math.exp(-(seconds - rungAt) / 1.2) * Math.cos((seconds - rungAt) * 9);
      hanging.rotation.z = reducedMotion ? 0 : Math.sin(seconds * 1.4) * 0.09 + swing;
      hanging.rotation.x = reducedMotion ? 0 : Math.sin(seconds * 1.1 + 1) * 0.06;
    },
  };
}
