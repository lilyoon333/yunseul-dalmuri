// 반딧불이: 광장·모닥불 주변과 연못 위, 숲 가장자리를 천천히 떠다니는 작은 금빛·연두빛.
// 각자 다른 속도와 반경으로 떠다니며, 위치와 밝기는 시간만으로 정해진다.
// 움직임 줄이기를 켜면 위치와 빛을 고정한다.
// 점 하나가 1~2픽셀 점으로 보이지 않도록, 빛 번짐 텍스처를 씌우고 3D 거리 기준 크기(sizeAttenuation)로 그린다.
import * as THREE from '../../vendor/three/three.module.js';
import { POND, PLAZA } from '../village-layout.js';
import { seededRandom } from '../random.js';

const COUNT = 76;
const SIZE = 0.52;         // 3D 거리 기준 크기(마을 단위). 가까우면 큼직하게, 멀면 작게 보인다
const DIM = new THREE.Color(0xe0b45c);     // 멀리 있을 때도 칙칙하지 않은 따뜻한 금빛
const BRIGHT = new THREE.Color(0xfff8c6); // 깜빡일 때의 노란빛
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
  // 두 느린 주기를 겹쳐 궤도가 단순한 원으로 반복되지 않게 한다.
  const flights = home.map(() => ({
    speed: 0.18 + random() * 0.19,
    span: 0.95 + random() * 1.35,
    phase: random() * Math.PI * 2,
    blink: 0.8 + random() * 0.95,
  }));

  return {
    update(seconds, reducedMotion) {
      home.forEach((spot, i) => {
        const flight = flights[i];
        const t = seconds * flight.speed;
        const a = t + spot.phase;
        const b = t * 0.61 + flight.phase;
        const range = reducedMotion ? 0 : flight.span;
        const offset = i * 3;
        positions[offset] = spot.x + range * (0.72 * Math.sin(a) + 0.4 * Math.cos(b));
        positions[offset + 1] = spot.y + (reducedMotion ? 0 :
          0.29 * Math.sin(1.7 * a + b) + 0.13 * Math.cos(2.3 * b));
        positions[offset + 2] = spot.z + range * (0.67 * Math.cos(0.83 * a) + 0.46 * Math.sin(b));
        const pulse = reducedMotion ? 0.6 : 0.5 + 0.5 * Math.sin(seconds * flight.blink + spot.phase);
        color.copy(DIM).lerp(spot.leafy ? LEAFY : BRIGHT, 0.28 + 0.68 * pulse);
        color.multiplyScalar(0.55 + 0.45 * pulse).toArray(colors, offset);
      });
      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.color.needsUpdate = true;
    },
    dispose() {
      texture.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}
