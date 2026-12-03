// 달빛 그네: 연못을 바라보고 앉는 나무 그네. 기둥·윗장·줄·나무 의자.
// 앉아 있으면 아주 천천히 흔들리고(움직임 줄이기에서는 멈춘다), 비어 있을 때는 바람에 살짝 흔들린다.
import * as THREE from '../../vendor/three/three.module.js';
import { SWING } from '../village-layout.js';
import { lowpoly } from './instancing.js';

const TOP = 3.0;        // 윗장 높이
const ROPE = 2.42;      // 윗장에서 의자까지의 줄 길이
const SEAT_Y = TOP - ROPE; // 의자가 매달린 높이
const WOOD = 0x8a6a49;

// 옆에서 봤을 때 A자로 벌어진 기둥 한 쌍
function sideFrame(scene, x) {
  [-1, 1].forEach((side) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.15, 6), lowpoly(WOOD));
    leg.position.set(x, 1.52, side * 0.42);
    leg.rotation.x = -side * 0.28; // 위에서 한 점으로 모인다
    scene.add(leg);
  });
}

export function addSwing(scene) {
  const group = new THREE.Group();
  group.position.set(SWING.x, 0, SWING.z);
  group.rotation.y = SWING.facing; // 앞(+z)이 연못 쪽

  // 두 옆면의 A자 기둥
  sideFrame(group, -1.15);
  sideFrame(group, 1.15);
  // 윗장(가로 막대)
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.5, 8), lowpoly(0x7a5c3e));
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, TOP, 0);
  group.add(bar);

  // 의자와 줄: 윗장을 축으로 함께 흔들리게 한 덩어리로 묶는다
  const pivot = new THREE.Group();
  pivot.position.set(0, TOP, 0);
  const ropeGeometry = new THREE.CylinderGeometry(0.018, 0.018, ROPE, 5);
  [-0.42, 0.42].forEach((x) => {
    const rope = new THREE.Mesh(ropeGeometry, lowpoly(0xd9cdb2));
    rope.position.set(x, -ROPE / 2, 0);
    pivot.add(rope);
  });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.09, 0.36), lowpoly(0x9c7550));
  seat.position.set(0, -ROPE, 0);
  pivot.add(seat);
  // 의자 옆의 작은 손잡이 줄
  [-0.5, 0.5].forEach((x) => {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, ROPE * 0.7, 5), lowpoly(0xd9cdb2));
    grip.position.set(x, -ROPE * 0.55, 0.02);
    pivot.add(grip);
  });
  group.add(pivot);
  scene.add(group);

  let seated = false;
  let now = 0;

  return {
    // 그네에 앉거나 일어날 때: 앉아 있으면 흔들림을 아주 작게 줄인다(캐릭터와 의자가 어긋나지 않게)
    setSeated(on) {
      seated = Boolean(on);
    },
    update(seconds, reducedMotion) {
      now = seconds;
      if (reducedMotion) {
        pivot.rotation.x = 0;
        return;
      }
      const breathe = Math.sin(now * 0.62) * 0.05; // 바람에 살짝
      const settle = Math.sin(now * 0.9 + 1.3) * 0.012;
      pivot.rotation.x = (seated ? breathe * 0.35 + settle : breathe) + Math.sin(now * 0.31) * 0.008;
    },
    seatY: SEAT_Y,
  };
}
