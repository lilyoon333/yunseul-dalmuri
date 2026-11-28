// 알바생: 카페 카운터 안에 서 있는 NPC 동물. 앞치마와 모자를 쓰고, 가끔 손을 흔들고, 가까이 가면 인사한다.
import * as THREE from '../../vendor/three/three.module.js';
import { CAFE, CAFE_SCALE } from '../village-layout.js';
import { CAFE_LINES, shouldGreet, pickLine } from '../cafe-lines.js';
import { createAnimal } from './animal3d.js';
import { createNameTag, createBubble } from './nametag.js';
import { placeAround } from './instancing.js';

const FLOOR = 0.1;          // 카페 바닥 높이
const BUBBLE_SECONDS = 3.6; // 말풍선이 떠 있는 시간
const WAVE_EVERY = 9;       // 손 흔들기 주기(초)
const WAVE_SECONDS = 1.0;

function outfit() {
  const cream = new THREE.MeshLambertMaterial({ color: 0xf6ead2 });
  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.06), cream);
  apron.position.set(0, 0.7, 0.5);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.05), cream);
  strap.position.set(0, 1.0, 0.45);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.12, 14), new THREE.MeshLambertMaterial({ color: 0xffffff }));
  cap.position.set(0, 1.64, 0.04);
  const puff = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 8), new THREE.MeshLambertMaterial({ color: 0xffffff }));
  puff.position.set(0, 1.78, 0.04);
  puff.scale.y = 0.55;
  return [apron, strap, cap, puff];
}

export function addBarista(scene) {
  const animal = createAnimal('bear');
  const tag = createNameTag('알바생', 2.4);
  const bubble = createBubble(4.4); // 간판(월드 높이 약 5.9)보다 위에 뜨게
  animal.group.add(...outfit(), tag.sprite, bubble.sprite);

  // 카운터 안쪽(뒤)에 서서 손님(광장 쪽)을 바라본다
  const spot = placeAround(CAFE, { x: 0, y: FLOOR * CAFE_SCALE, z: -0.35 * CAFE_SCALE });
  animal.group.position.set(spot.x, spot.y, spot.z);
  animal.group.scale.setScalar(1.6); // 카운터 너머로 잘 보이게 크게
  animal.group.rotation.y = CAFE.facing;
  scene.add(animal.group);

  let lastGreetAt = -Infinity;
  let hideAt = 0;
  let spoken = 0;
  let pending = null; // 다음 그리기에서 말풍선으로 띄울 글(카페에서 음료를 고를 때)

  function greet(seconds, isFirst) {
    bubble.say(pickLine(Math.random, isFirst));
    lastGreetAt = seconds;
    hideAt = seconds + BUBBLE_SECONDS;
    spoken += 1;
  }

  return {
    // playerPosition: 내 위치 {x, z}. 가까이 오면 스스로 인사한다.
    update(seconds, reducedMotion, playerPosition) {
      if (pending) { // 손님이 고른 음료에 건네는 말
        bubble.say(pending);
        hideAt = seconds + BUBBLE_SECONDS;
        pending = null;
      }
      animal.pose({ phase: 0, moving: false, seconds, reducedMotion });
      const waving = !reducedMotion && seconds % WAVE_EVERY < WAVE_SECONDS;
      const t = (seconds % WAVE_EVERY) / WAVE_SECONDS;
      animal.group.rotation.z = waving ? Math.sin(t * Math.PI * 4) * 0.12 : 0;
      animal.group.position.y = FLOOR * CAFE_SCALE + (waving ? Math.abs(Math.sin(t * Math.PI * 2)) * 0.1 : 0);

      const distance = Math.hypot(playerPosition.x - animal.group.position.x, playerPosition.z - animal.group.position.z);
      if (shouldGreet(distance, seconds - lastGreetAt)) greet(seconds, spoken === 0);
      if (seconds > hideAt) bubble.hide();
    },
    // 손님이 카페를 눌러서 가게 앞까지 왔을 때(쿨다운과 상관없이 인사)
    greetNow(seconds) {
      greet(seconds, spoken === 0);
    },
    // 정해진 말을 한 번 띄운다(카페에서 음료를 골랐을 때)
    say(text) {
      pending = typeof text === 'string' && text ? text : null;
    },
    lines: CAFE_LINES.length,
    dispose() {
      tag.dispose();
      bubble.dispose();
      animal.dispose();
    },
  };
}
