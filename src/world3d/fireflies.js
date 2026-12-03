// 반딧불이: 광장·모닥불 주변과 연못 위, 숲 가장자리를 천천히 떠다니는 작은 금빛·연두빛.
// 캐릭터가 가까이 오면 주변으로 모여들어 둥실둥실 감싸며 더 밝게 반짝인다.
// 움직임 줄이기를 켜면 제자리에서 깜빡이기만 한다.
// 점 하나가 1~2픽셀 점으로 보이지 않도록, 빛 번짐 텍스처를 씌우고 3D 거리 기준 크기(sizeAttenuation)로 그린다.
import * as THREE from '../../vendor/three/three.module.js';
import { POND, PLAZA } from '../village-layout.js';
import { seededRandom } from '../random.js';

const COUNT = 76;
const GATHER_RADIUS = 12;  // 이 거리 안에 들어오면 반딧불이가 모여든다
const SIZE = 0.52;         // 3D 거리 기준 크기(마을 단위). 가까우면 큼직하게, 멀면 작게 보인다
const DIM = new THREE.Color(0xe0b45c);     // 멀리 있을 때도 칙칙하지 않은 따뜻한 금빛
const BRIGHT = new THREE.Color(0xfff8c6); // 다가오면 밝아지는 노란빛
const LEAFY = new THREE.Color(0xd8f29e);  // 연두빛 반딧불이

// 동글동글 빛 번짐: 64x64 캔버스 가운데에 밝은 노랑 코어를 두고, 바깥으로 갈수록
// 노랑 → 연두 기운으로 부드럽게 퍼지며 사라지는 원을 그려 점 텍스처로 쓴다.
function createGlowTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255, 255, 248, 1)');      // 또렷한 코어
  gradient.addColorStop(0.26, 'rgba(255, 252, 214, 1)');
  gradient.addColorStop(0.44, 'rgba(255, 234, 145, 0.6)'); // 노란 번짐
  gradient.addColorStop(0.64, 'rgba(236, 228, 135, 0.2)');
  gradient.addColorStop(0.85, 'rgba(190, 210, 115, 0.04)'); // 연두 기운이 도는 바깥 테
  gradient.addColorStop(1, 'rgba(160, 190, 90, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

// 어디에 얼마나 둘지: 광장·모닥불 둘레 35%, 연못 위 45%, 숲 가장자리 20%.
function makeSpot(random, index) {
  const roll = random();
  const leafy = index % 3 === 0;
  const phase = random() * 6.28;
  if (roll < 0.45) {
    const angle = random() * Math.PI * 2;
    const distance = 1.5 + random() * 6.5;
    return {
      x: POND.x + Math.cos(angle) * distance, z: POND.z + Math.sin(angle) * distance,
      y: 0.7 + random() * 1.3, phase, leafy,
    };
  }
  if (roll < 0.8) {
    const angle = random() * Math.PI * 2;
    const distance = 2.4 + random() * 6;
    return {
      x: PLAZA.x + Math.cos(angle) * distance, z: PLAZA.z + Math.sin(angle) * distance,
      y: 0.8 + random() * 1.6, phase, leafy,
    };
  }
  const angle = random() * Math.PI * 2;
  const ring = 15 + random() * 7;
  return {
    x: Math.cos(angle) * ring, z: Math.sin(angle) * ring,
    y: 0.9 + random() * 2.1, phase, leafy,
  };
}

export function addFireflies(scene) {
  const random = seededRandom(61);
  const home = Array.from({ length: COUNT }, (_, i) => makeSpot(random, i));

  const positions = new Float32Array(COUNT * 3);
  const colors = new Float32Array(COUNT * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const texture = createGlowTexture();
  const material = new THREE.PointsMaterial({
    color: 0xffffff, vertexColors: true, size: SIZE, sizeAttenuation: true, map: texture,
    transparent: true, opacity: 0.95, depthWrite: false, alphaTest: 0.01,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false; // 점이 마을 곳곳에 흩어져 있어도 화면 밖 판정으로 사라지지 않게
  scene.add(points);

  const color = new THREE.Color();
  let gather = 0; // 내 주변에 모인 정도(0~1): 몸을 감싸는 밝기

  return {
    update(seconds, reducedMotion, rig, me) {
      let near = 0; // 이번 장면에 가까이 있는 반딧불이 수(감싸는 빛의 세기)
      home.forEach((spot, i) => {
        const dx = me ? me.x - spot.x : 99;
        const dz = me ? me.z - spot.z : 99;
        const distance = Math.hypot(dx, dz);
        const pull = me && !reducedMotion ? Math.max(0, Math.min(1, (GATHER_RADIUS - distance) / 6)) : 0;
        if (pull > 0.2) near += 1;
        const driftX = reducedMotion ? 0 : Math.sin(seconds * 0.4 + spot.phase) * 0.8;
        const driftY = reducedMotion ? 0 : Math.sin(seconds * 0.7 + spot.phase * 2) * 0.35;
        const driftZ = reducedMotion ? 0 : Math.cos(seconds * 0.35 + spot.phase) * 0.8;
        // 가까이 오면 캐릭터 둘레를 천천히 도는 자리로 모여든다
        const orbitAngle = seconds * 0.7 + spot.phase + i * 0.7;
        const orbitRadius = 0.85 + (i % 5) * 0.16; // 0.85~1.49: 캐릭터를 부드럽게 감싸 돌 정도
        const targetX = me ? me.x + Math.cos(orbitAngle) * orbitRadius : 0;
        const targetZ = me ? me.z + Math.sin(orbitAngle) * orbitRadius : 0;
        const targetY = 0.95 + Math.sin(seconds * 1.1 + spot.phase) * 0.28;
        const x = (spot.x + driftX) * (1 - pull) + targetX * pull;
        const y = (spot.y + driftY) * (1 - pull) + targetY * pull;
        const z = (spot.z + driftZ) * (1 - pull) + targetZ * pull;
        positions.set([x, y, z], i * 3);

        // 멀리 있으면 은은하게, 가까이 오면 따뜻하고 밝게(연두빛 반딧불이는 살짝 다르게)
        const twinkle = reducedMotion ? 0.85 : 0.72 + 0.28 * Math.sin(seconds * 1.6 + spot.phase * 3);
        const glow = Math.min(1, (reducedMotion ? 0.45 : 0.4) + twinkle * 0.35 + pull * 0.6);
        color.copy(DIM).lerp(spot.leafy ? LEAFY : BRIGHT, glow);
        colors.set([color.r, color.g, color.b], i * 3);
      });
      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.color.needsUpdate = true;
      const target = Math.min(1, near / 18); // 넓힌 반경(12) 안에서 모인 수만큼 감싸는 빛이 강해진다
      gather += (target - gather) * (reducedMotion ? 1 : 0.12);
      material.size = SIZE + gather * 0.16; // 가까이 모이면 조금 더 큼직하게 빛난다
      material.opacity = 0.88 + gather * 0.1;
    },
    dispose() {
      texture.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}
