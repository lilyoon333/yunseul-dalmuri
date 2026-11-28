// 미니 카페(폭 3.6·깊이 2.8): 어두운 나무 벽, 크림색 카운터, 줄무늬 차양, 따뜻한 조명. 아늑하고 조용한 커피 한 잔의 분위기.
// 특정 브랜드의 이름·로고·광고 속 모습은 쓰지 않는다(상표와 초상). 가게 간판은 "윤슬 카페"다.
import * as THREE from '../../vendor/three/three.module.js';
import { CAFE, CAFE_SCALE } from '../village-layout.js';
import { mergeParts } from './merge.js';

const WOOD_DARK = 0x4a2f22;
const WOOD = 0x5b3a29;
const CREAM = 0xf3e6c8;
const AWNING_RED = 0x8a3b2a;
const WARM = 0xffd98a;

const box = (color, position, size, rotation = [0, 0, 0]) => ({ geometry: new THREE.BoxGeometry(...size), color, position, scale: 1, rotation });
const cup = (color, position, scale = 1) => ({ geometry: new THREE.CylinderGeometry(0.09, 0.07, 0.14, 10), color, position, scale });

// 한 번에 그리려고 모두 한 덩어리로 합친다(색은 부품마다).
function bodyParts() {
  const stripes = Array.from({ length: 7 }, (_, i) =>
    box(i % 2 === 0 ? AWNING_RED : CREAM, [-1.8 + i * 0.6, 2.28, 1.5], [0.6, 0.05, 1.05], [0.42, 0, 0]));
  const valance = Array.from({ length: 7 }, (_, i) =>
    box(i % 2 === 0 ? AWNING_RED : CREAM, [-1.8 + i * 0.6, 1.98, 1.93], [0.6, 0.2, 0.04]));
  return [
    box(0x7a5a40, [0, 0.05, 0], [3.8, 0.1, 3.0]),                  // 바닥
    box(WOOD_DARK, [0, 1.25, -1.3], [3.6, 2.4, 0.14]),             // 뒷벽
    box(0x56362a, [-1.8, 1.25, -0.05], [0.14, 2.4, 2.7]),          // 왼쪽 벽
    box(0x56362a, [1.8, 1.25, -0.05], [0.14, 2.4, 2.7]),           // 오른쪽 벽
    box(0x8a6a4a, [0, 1.6, -1.1], [3.0, 0.06, 0.3]),               // 뒤 선반
    ...[-1.1, -0.7, -0.3, 0.1, 0.5, 0.9].map((x, i) => cup(i % 2 ? 0xe7d2b0 : 0xffffff, [x, 1.7, -1.1])),
    box(WOOD, [0, 0.4, 0.6], [3.0, 0.8, 0.5]),                     // 카운터 몸통(낮게: 안쪽 알바생이 보이게)
    box(CREAM, [0, 0.83, 0.6], [3.2, 0.07, 0.62]),                 // 카운터 윗판
    box(0x2d2a2c, [-0.8, 1.12, 0.5], [0.45, 0.5, 0.35]),           // 커피 머신
    box(0x8a8a90, [-0.8, 0.92, 0.7], [0.3, 0.04, 0.12]),
    { geometry: new THREE.CylinderGeometry(0.1, 0.08, 0.14, 12), color: 0xffffff, position: [0.5, 0.97, 0.72], scale: 1 }, // 머그잔 둘
    { geometry: new THREE.CylinderGeometry(0.1, 0.08, 0.14, 12), color: 0xf3d9b0, position: [0.88, 0.97, 0.66], scale: 1 },
    box(CREAM, [0, 2.5, -0.95], [4.2, 0.14, 1.4], [0.06, 0, 0]),   // 지붕(뒤쪽만: 위에서 안쪽이 보이게)
    ...stripes, ...valance,
    box(WOOD_DARK, [0, 2.95, 0.2], [1.9, 0.5, 0.1]),               // 간판 판
    box(0x6b4a32, [-2.05, 0.28, 1.25], [0.34, 0.36, 0.34]),        // 화분
    { geometry: new THREE.SphereGeometry(0.3, 10, 8), color: 0x4f9a66, position: [-2.05, 0.68, 1.25], scale: 1 },
  ];
}

// 간판 글씨("윤슬 카페")를 그림으로 그려 판 앞면에 붙인다
function signText() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.font = '700 64px "Noto Sans KR", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
  ctx.fillStyle = '#f3e6c8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('☕ 윤슬 카페', 256, 66);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.45), new THREE.MeshBasicMaterial({ map: texture, transparent: true }));
  mesh.position.set(0, 2.95, 0.26);
  return mesh;
}

// 따뜻한 전구: 안쪽 매단 등 둘과 차양 끝 줄전구
function lights() {
  const glow = new THREE.MeshBasicMaterial({ color: WARM });
  const halo = new THREE.MeshBasicMaterial({ color: 0xffc766, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending });
  const group = new THREE.Group();
  for (const x of [-0.7, 0.7]) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), glow);
    bulb.position.set(x, 2.15, 0.15);
    const aura = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), halo);
    aura.position.copy(bulb.position);
    group.add(bulb, aura);
  }
  const positions = new Float32Array(8 * 3);
  for (let i = 0; i < 8; i += 1) positions.set([-1.75 + i * 0.5, 1.93, 1.97], i * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  group.add(new THREE.Points(geometry, new THREE.PointsMaterial({ color: WARM, size: 6, sizeAttenuation: false })));
  return group;
}

// 머그잔 위로 피어오르는 김
function steam() {
  const positions = new Float32Array(6 * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({ color: 0xffffff, size: 9, sizeAttenuation: false, transparent: true, opacity: 0.35, depthWrite: false });
  return { points: new THREE.Points(geometry, material), positions, geometry, material };
}

export function addCafe(scene) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(mergeParts(bodyParts()), new THREE.MeshLambertMaterial({ vertexColors: true }));
  const vapor = steam();
  const lamp = new THREE.PointLight(0xffc27a, 6, 7, 1.5); // 안쪽을 따뜻하게 비춰 알바생이 잘 보이게
  lamp.position.set(0, 2, 0.4);
  group.add(body, signText(), lights(), vapor.points, lamp);
  group.position.set(CAFE.x, 0, CAFE.z);
  group.rotation.y = CAFE.facing;
  group.scale.setScalar(CAFE_SCALE);
  scene.add(group);

  return {
    update(seconds, reducedMotion) {
      for (let i = 0; i < 6; i += 1) {
        const mug = i < 3 ? 0.5 : 0.88;
        const rise = reducedMotion ? 0.3 : (seconds * 0.35 + i * 0.37) % 1;
        vapor.positions.set([mug + Math.sin(seconds * 1.3 + i) * 0.04, 1.07 + rise * 0.55, 0.7], i * 3);
      }
      vapor.geometry.attributes.position.needsUpdate = true;
      vapor.material.opacity = reducedMotion ? 0.3 : 0.28 + 0.12 * Math.sin(seconds * 2);
    },
  };
}
