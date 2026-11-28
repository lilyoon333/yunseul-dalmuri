// 눈 오는 밤: 마을 위로 조용히 흩날리는 눈송이. 가벼운 점 파티클 수백 개만 쓴다(모바일 부담 없게).
// 분위기 토글(world.setSnow)로 켜고 끈다. 움직임 줄이기에서는 떨어지지 않고 엷게 흩어진 눈으로만 둔다.
import * as THREE from '../../vendor/three/three.module.js';
import { seededRandom } from '../random.js';

const HEIGHT = 22; // 눈이 내려오기 시작하는 높이(바닥 0부터)

// 가까운 눈은 조금 크고 빠르게, 먼 눈은 작고 느리게 둔다. 크기는 3D 거리 기준(sizeAttenuation)이라
// 가까이 지나가는 눈은 크게, 먼 눈은 작게 보인다.
const LAYERS = [
  { count: 380, size: 0.26, speed: 1.3, spread: 26 },
  { count: 90, size: 0.38, speed: 2.0, spread: 20 },
];

// 동글동글 보송한 눈송이: 64x64 캔버스에 가운데는 하얗고 바깥으로 투명해지는 원을 그려 텍스처로 쓴다.
function createFlakeTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.35, 'rgba(244, 249, 255, 0.85)');
  gradient.addColorStop(0.65, 'rgba(226, 238, 255, 0.35)');
  gradient.addColorStop(1, 'rgba(226, 238, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function createLayer(scene, random, texture, { count, size, speed, spread }) {
  const flakes = Array.from({ length: count }, () => ({
    x: (random() * 2 - 1) * spread,
    z: (random() * 2 - 1) * spread,
    y: random() * HEIGHT,
    speed: speed * (0.75 + random() * 0.5),
    sway: random() * Math.PI * 2,      // 좌우로 흔들리는 시작 위치
    swaySpeed: 0.5 + random() * 0.5,   // 흔들리는 빠르기
  }));
  const positions = new Float32Array(count * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: 0xf2f7ff, size, map: texture, sizeAttenuation: true,
    transparent: true, opacity: 0.9, depthWrite: false, alphaTest: 0.01,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false; // 눈을 끄고 켜도 위치를 이어서 계산한다
  points.visible = false;
  scene.add(points);
  return { flakes, positions, geometry, material, points };
}

export function addSnow(scene) {
  const random = seededRandom(97);
  const texture = createFlakeTexture();
  const layers = LAYERS.map((shape) => createLayer(scene, random, texture, shape));
  let enabled = false;
  let lastSeconds = null;

  function setVisible(on) {
    for (const layer of layers) layer.points.visible = on;
  }

  return {
    setEnabled(on) {
      enabled = Boolean(on);
      lastSeconds = null; // 껐다 켜도 그 자리에서 다시 내리게 시간을 새로 잰다
      setVisible(enabled);
    },
    isEnabled: () => enabled,
    dispose() {
      texture.dispose();
      for (const layer of layers) {
        layer.geometry.dispose();
        layer.material.dispose();
      }
    },
    // focus: 카메라가 바라보는 바닥 지점. 눈은 늘 내 둘레에서 내린다.
    update(seconds, reducedMotion, focus) {
      if (!enabled) return;
      const delta = lastSeconds === null ? 0 : Math.min(0.1, seconds - lastSeconds);
      lastSeconds = seconds;
      for (const { flakes, positions, geometry, material } of layers) {
        flakes.forEach((flake, i) => {
          if (!reducedMotion) {
            flake.y -= flake.speed * delta;
            if (flake.y < 0) flake.y += HEIGHT; // 바닥에 닿으면 위에서 다시 내린다
          }
          // 좌우로 살랑살랑 흔들리며 내린다(움직임 줄이기에서는 흔들지 않는다).
          const sway = reducedMotion ? 0 : Math.sin(seconds * flake.swaySpeed + flake.sway) * 1.1;
          positions.set([focus.x + flake.x + sway, flake.y + 0.2, focus.z + flake.z], i * 3);
        });
        geometry.attributes.position.needsUpdate = true;
        material.opacity = reducedMotion ? 0.55 : 0.9;
      }
    },
  };
}
