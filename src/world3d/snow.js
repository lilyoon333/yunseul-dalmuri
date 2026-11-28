// 눈 오는 밤: 마을 위로 조용히 흩날리는 눈송이. 가벼운 점 파티클 420개만 쓴다(모바일 부담 없게).
// 분위기 토글(world.setSnow)로 켜고 끈다. 움직임 줄이기에서는 떨어지지 않고 엷게 흩어진 눈으로만 둔다.
import * as THREE from '../../vendor/three/three.module.js';
import { seededRandom } from '../random.js';

const HEIGHT = 24; // 눈이 내려오기 시작하는 높이(바닥 0부터)

// 가까운 눈은 조금 크고 빠르게, 먼 눈은 작고 느리게 둔다(점 크기는 화면 픽셀 단위라 폰에서도 가볍다).
const LAYERS = [
  { count: 330, size: 2.2, speed: 0.8, spread: 34 },
  { count: 90, size: 3.6, speed: 1.25, spread: 26 },
];

function createLayer(scene, random, { count, size, speed, spread }) {
  const flakes = Array.from({ length: count }, () => ({
    x: (random() * 2 - 1) * spread,
    z: (random() * 2 - 1) * spread,
    y: random() * HEIGHT,
    speed: speed * (0.7 + random() * 0.6),
    sway: random() * Math.PI * 2,
  }));
  const positions = new Float32Array(count * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: 0xe8efff, size, sizeAttenuation: false, transparent: true, opacity: 0.85, depthWrite: false,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false; // 눈을 끄고 켜도 위치를 이어서 계산한다
  points.visible = false;
  scene.add(points);
  return { flakes, positions, geometry, material, points };
}

export function addSnow(scene) {
  const random = seededRandom(97);
  const layers = LAYERS.map((shape) => createLayer(scene, random, shape));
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
    // focus: 카메라가 바라보는 바닥 지점. 눈은 늘 내 둘레에서 내린다.
    update(seconds, reducedMotion, focus) {
      if (!enabled) return;
      const delta = lastSeconds === null ? 0 : Math.min(0.1, seconds - lastSeconds);
      lastSeconds = seconds;
      for (const { flakes, positions, geometry, material } of layers) {
        flakes.forEach((flake, i) => {
          if (!reducedMotion) {
            flake.y -= flake.speed * delta;
            if (flake.y < 0) flake.y += HEIGHT;
          }
          const sway = reducedMotion ? 0 : Math.sin(seconds * 0.45 + flake.sway) * 0.6;
          positions.set([focus.x + flake.x + sway, flake.y + 0.2, focus.z + flake.z], i * 3);
        });
        geometry.attributes.position.needsUpdate = true;
        material.opacity = reducedMotion ? 0.55 : 0.8;
      }
    },
  };
}
