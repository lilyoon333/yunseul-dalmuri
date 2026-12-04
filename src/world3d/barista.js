// 알바생: 카페 카운터 안에 서 있는 NPC 흰 토끼. 크림 니트에 브라운 카페 앞치마를 입고, 가끔 손을 흔들고, 가까이 가면 인사한다.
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

const KNIT = 0xf5ecd8;        // 포근한 크림 니트 스웨터
const KNIT_RIB = 0xe6d7bb;    // 밑단·소매 시보리(한 톤 진하게)
const APRON = 0x7d5537;       // 따뜻한 카페 브라운(코코아) 앞치마
const APRON_DARK = 0x63412a;  // 어깨끈·윗단 테두리·허리끈
const APRON_CREAM = 0xf2e7d2; // 앞치마의 크림 라벨 테두리·라떼 컵 포인트
const PAW = 0xfffcf4;         // 동그란 흰 손(크림 소매와 구분되게 한 톤 밝게)
const MOUTH = 0x4a3340;       // 코 아래 ㅅ 모양 입

const unitSphere = new THREE.SphereGeometry(1, 18, 12);

// 몸을 감싸는 니트의 옆선. 아래(밑단)는 살짝 퍼지는 A라인, 목 쪽으로 오므라들어 라운드 넥을 만든다.
// 슬림하게 세운 'rabbit'({ slim: true }) 몸통(반지름 x 0.36·z 0.34, 흰 배 앞 z 약 0.33)을 덮도록 그보다 조금 크게 잡았다.
const SWEATER_PROFILE = [
  [0.33, 0.35], [0.36, 0.44], [0.375, 0.56], [0.372, 0.68], [0.355, 0.8], [0.32, 0.9], [0.27, 0.975], [0.235, 1.02],
];

// 앞치마 가슴판(비브)의 옆선. 니트 옆선보다 0.018쯤 바깥에 두어 겹치지 않고, 윗단은 목 바로 아래(카운터 위로 보이는 가슴)까지 올린다.
const BIB_PROFILE = [
  [0.384, 0.44], [0.390, 0.56], [0.386, 0.7], [0.368, 0.82], [0.340, 0.9], [0.318, 0.94],
];
const BIB_ARC = 1.2; // 가슴판이 앞쪽만 감싸는 각(약 69도) — 양 어깨의 크림 니트가 남아 앞치마로 읽힌다

// 흰 토끼(animal3d의 'rabbit', slim 변형) 위에 입히는 크림 니트 + 브라운 카페 앞치마.
// 몸통 니트·밑단 시보리·양팔 소매, 그 위로 가슴판·크림 윗단·양쪽 어깨끈·허리끈·라떼 컵 포인트로 만든다.
function outfit() {
  const knit = new THREE.MeshLambertMaterial({ color: KNIT, emissive: 0x6e6650 });   // 밤 조명에서도 크림빛이 푸르스름하게 죽지 않게 따뜻한 기운
  const rib = new THREE.MeshLambertMaterial({ color: KNIT_RIB, emissive: 0x5f5844 });
  const apron = new THREE.MeshLambertMaterial({ color: APRON, emissive: 0x2a1a10, side: THREE.DoubleSide });
  const apronDark = new THREE.MeshLambertMaterial({ color: APRON_DARK, emissive: 0x21140c });
  const cream = new THREE.MeshLambertMaterial({ color: APRON_CREAM, emissive: 0x3a352c, side: THREE.DoubleSide });
  const paw = new THREE.MeshLambertMaterial({ color: PAW, emissive: 0x3d382f });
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
  // 옆선을 따라 앞쪽 일부만 감싸는 곡면(가슴판·테두리 띠).
  const bandPart = (profile, material, segments = 26) => {
    const geometry = new THREE.LatheGeometry(
      profile.map(([radius, y]) => new THREE.Vector2(radius, y)),
      segments,
      -BIB_ARC / 2,
      BIB_ARC,
    );
    geometries.push(geometry);
    return add(geometry, material, [0, 0, 0]);
  };

  // 몸통을 감싸는 크림 니트(목 쪽으로 오므라드는 라운드 넥)
  const sweater = new THREE.LatheGeometry(SWEATER_PROFILE.map(([radius, y]) => new THREE.Vector2(radius, y)), 30);
  geometries.push(sweater);
  add(sweater, knit, [0, 0, 0]);

  // 밑단 시보리
  torusPart(rib, 0.325, 0.035, [0, 0.355, 0]);

  // 양팔 소매, 시보리 커프, 동그란 흰 손
  [-1, 1].forEach((side) => {
    spherePart(knit, [side * 0.4, 0.64, 0.03], [0.085, 0.115, 0.085], [0, 0, -side * 0.5]);
    spherePart(rib, [side * 0.455, 0.56, 0.055], [0.055, 0.045, 0.055]);
    spherePart(paw, [side * 0.475, 0.515, 0.075], [0.06, 0.055, 0.06]);
  });

  // 브라운 앞치마 가슴판과 그 윗단의 크림 테두리
  bandPart(BIB_PROFILE, apron);
  bandPart([[0.346, 0.888], [0.322, 0.938]], cream);

  // 양쪽 어깨끈: 가슴판 윗단에서 어깨를 넘어 등으로 돌아간다(카운터 너머로 가슴만 보여도 앞치마로 읽히게)
  [-1, 1].forEach((side) => {
    const geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.145, 0.905, 0.29),
      new THREE.Vector3(side * 0.215, 0.94, 0.28),
      new THREE.Vector3(side * 0.275, 0.94, 0.17),
      new THREE.Vector3(side * 0.318, 0.92, 0.02),
      new THREE.Vector3(side * 0.33, 0.87, -0.14),
      new THREE.Vector3(side * 0.3, 0.8, -0.24),
      new THREE.Vector3(side * 0.26, 0.72, -0.32),
    ]), 24, 0.017, 6, false);
    geometries.push(geometry);
    add(geometry, apronDark, [0, 0, 0]);
  });

  // 허리끈(가슴판 밑단을 감싸는 얇은 띠)
  torusPart(apronDark, 0.372, 0.016, [0, 0.44, 0]);

  // 가슴 왼쪽의 크림 라떼 컵 포인트(컵·손잡이·받침)
  const cup = new THREE.CylinderGeometry(0.036, 0.027, 0.048, 14);
  geometries.push(cup);
  add(cup, cream, [-0.072, 0.845, 0.352]);
  const cupHandle = new THREE.TorusGeometry(0.016, 0.006, 6, 14);
  geometries.push(cupHandle);
  add(cupHandle, cream, [-0.022, 0.848, 0.354]);
  const saucer = new THREE.TorusGeometry(0.043, 0.006, 6, 16);
  geometries.push(saucer);
  add(saucer, cream, [-0.072, 0.817, 0.352], [1, 1, 1], [Math.PI / 2, 0, 0]);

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
      [knit, rib, apron, apronDark, cream, paw, mouth].forEach((material) => material.dispose());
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
