// 알바생: 카페 카운터 안에 서 있는 NPC 흰 토끼. 베이지 니트를 입고, 가끔 손을 흔들고, 가까이 가면 인사한다.
import * as THREE from '../../vendor/three/three.module.js';
import { CAFE, CAFE_SCALE } from '../village-layout.js';
import { CAFE_LINES, shouldGreet, pickLine } from '../cafe-lines.js';
import { createAnimal } from './animal3d.js';
import { createNameTag, createBubble } from './nametag.js';
import { placeAround } from './instancing.js';

const FLOOR = 0.1;          // 카페 바닥 높이
const STAND_LIFT = 0.25;    // 카운터(높이 약 1.74) 너머로 니트 차림이 보이도록 살짝 높여 세운다
const BUBBLE_SECONDS = 3.6; // 말풍선이 떠 있는 시간
const WAVE_EVERY = 9;       // 손 흔들기 주기(초)
const WAVE_SECONDS = 1.0;

const KNIT = 0xf9ea8a;        // 파스텔 레몬 옐로우 니트 스웨터
const KNIT_RIB = 0xebd874;    // 밑단·소매 시보리(한 톤 진하게)
const SILHOUETTE = 0xfffbef;  // 가슴 앞 흰 토끼 장식
const MOUTH = 0x4a3340;       // 코 아래 ㅅ 모양 입

const unitSphere = new THREE.SphereGeometry(1, 18, 12);

// 몸을 감싸는 니트의 옆선. 아래(밑단)는 살짝 퍼지는 A라인, 목 쪽으로 오므라들어 라운드 넥을 만든다.
// 슬림하게 세운 'rabbit'({ slim: true }) 몸통(반지름 x 0.36·z 0.34, 흰 배 앞 z 약 0.33)을 덮도록 그보다 조금 크게 잡았다.
const SWEATER_PROFILE = [
  [0.33, 0.35], [0.36, 0.44], [0.375, 0.56], [0.372, 0.68], [0.355, 0.8], [0.32, 0.9], [0.27, 0.975], [0.235, 1.02],
];

// 흰 토끼(animal3d의 'rabbit', slim 변형) 위에 입히는 파스텔 옐로우 니트. 몸통·밑단 시보리·양팔 소매·가슴의 흰 토끼 장식으로 만든다.
function outfit() {
  const knit = new THREE.MeshLambertMaterial({ color: KNIT, emissive: 0x7a7a30 }); // 밤 조명에서도 노란기가 죽지 않게 옅은 노란 기운
  const rib = new THREE.MeshLambertMaterial({ color: KNIT_RIB, emissive: 0x626122 });
  const cream = new THREE.MeshLambertMaterial({ color: SILHOUETTE });
  const mouth = new THREE.MeshLambertMaterial({ color: MOUTH });
  const parts = [];
  const geometries = [];

  const add = (geometry, material, position, scale = [1, 1, 1], rotation = [0, 0, 0]) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    mesh.rotation.set(...rotation);
    parts.push(mesh);
    return mesh;
  };
  const spherePart = (material, position, scale, rotation) => add(unitSphere, material, position, scale, rotation);
  const torusPart = (material, radius, tube, position) => {
    const geometry = new THREE.TorusGeometry(radius, tube, 8, 26);
    geometries.push(geometry);
    return add(geometry, material, position, [1, 1, 1], [Math.PI / 2, 0, 0]);
  };

  // 몸통을 감싸는 니트(목 쪽으로 오므라드는 라운드 넥)
  const sweater = new THREE.LatheGeometry(SWEATER_PROFILE.map(([radius, y]) => new THREE.Vector2(radius, y)), 30);
  geometries.push(sweater);
  add(sweater, knit, [0, 0, 0]);

  // 밑단 시보리
  torusPart(rib, 0.325, 0.035, [0, 0.355, 0]);

  // 양팔 소매, 시보리 커프, 동그란 흰 손
  [-1, 1].forEach((side) => {
    spherePart(knit, [side * 0.4, 0.64, 0.03], [0.085, 0.115, 0.085], [0, 0, -side * 0.5]);
    spherePart(rib, [side * 0.455, 0.56, 0.055], [0.055, 0.045, 0.055]);
    spherePart(cream, [side * 0.475, 0.515, 0.075], [0.06, 0.055, 0.06]);
  });

  // 가슴 앞 흰 토끼 실루엣(동그란 머리 + 쫑긋 긴 귀)
  spherePart(cream, [0, 0.72, 0.36], [0.065, 0.06, 0.032]);
  [-1, 1].forEach((side) => {
    spherePart(cream, [side * 0.036, 0.822, 0.335], [0.022, 0.095, 0.021], [-0.45, 0, -side * 0.16]);
  });

  // 코 아래 작은 ㅅ 모양 입
  [-1, 1].forEach((side) => {
    const geometry = new THREE.BoxGeometry(0.026, 0.012, 0.012);
    geometries.push(geometry);
    add(geometry, mouth, [side * 0.014, 1.1, 0.432], [1, 1, 1], [0, 0, side * 0.55]);
  });

  return {
    parts,
    dispose: () => {
      geometries.forEach((geometry) => geometry.dispose());
      [knit, rib, cream, mouth].forEach((material) => material.dispose());
    },
  };
}

export function addBarista(scene) {
  const animal = createAnimal('rabbit', { slim: true });
  const knit = outfit();
  const tag = createNameTag('서윤', 2.55); // 쫑긋 선 귀(끝 높이 약 2.18) 위에 뜨게
  const bubble = createBubble(4.4); // 간판(월드 높이 약 5.9)보다 위에 뜨게
  animal.group.add(...knit.parts, tag.sprite, bubble.sprite);

  const standY = FLOOR * CAFE_SCALE + STAND_LIFT;

  // 카운터 안쪽(뒤)에 서서 손님(광장 쪽)을 바라본다
  const spot = placeAround(CAFE, { x: 0, y: standY, z: -0.35 * CAFE_SCALE });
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
      animal.group.position.y = standY + (waving ? Math.abs(Math.sin(t * Math.PI * 2)) * 0.1 : 0);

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
      knit.dispose();
      animal.dispose();
    },
  };
}
