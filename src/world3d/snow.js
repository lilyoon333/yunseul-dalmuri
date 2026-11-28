// 눈 오는 밤: 마을 위로 눈이 살랑살랑 내리는 장면. 가벼운 점 파티클 네 겹(총 ~470개)만 쓴다(모바일 부담 없게).
// 폭설처럼 시야를 가리지 않게 잔잔하게 내린다.
// 배경 잔눈 → 중간 눈송이 → 가까운 앞눈(보케) → 가끔 섞여 내리는 하트 눈 순으로,
// 크고 가까운 눈이 화면을 채워 밤하늘 별과 헷갈리지 않는다.
// 분위기 토글(world.setSnow)로 켜고 끈다. 움직임 줄이기에서도 멈추지 않고 0.45배로 잔잔히 내린다.
import * as THREE from '../../vendor/three/three.module.js';
import { seededRandom } from '../random.js';

const HEIGHT = 16; // 눈이 내려오기 시작하는 높이(바닥 0부터). 낮게 잡아 화면 안에서 눈이 촘촘히 쏟아진다

// 가까운 눈은 조금 크고 빠르게, 먼 눈은 작고 느리게 둔다. 크기는 3D 거리 기준(sizeAttenuation)이라
// 가까이 지나가는 눈은 크게, 먼 눈은 작게 보인다.
const LAYERS = [
  { count: 220, size: 0.28, speed: 2.0, spread: 22, opacity: 0.75 }, // 배경 잔눈
  { count: 140, size: 0.44, speed: 2.8, spread: 16, opacity: 0.9 },  // 중간 눈송이
  { count: 60, size: 0.65, speed: 3.6, spread: 11, opacity: 0.95 },  // 가까운 포근한 앞눈(보케)
  { count: 50, size: 1.45, speed: 2.3, spread: 13, opacity: 0.92, color: 0xffe8f3, heart: true }, // 가끔 섞이는 하트 눈
];

const WIND_X = 0.5; // 은은한 대각선 바람(1초에 옆으로 흐르는 거리)
const REDUCED_MOTION_SCALE = 0.45; // 움직임 줄이기에서도 이 배속으로 잔잔히 내린다
const HEART_MAX_SCREEN = 0.11; // 하트는 화면 짧은 변의 11%보다 크게 보이지 않게(카메라 바로 앞을 지나도 얼굴만 한 하트가 되지 않게)

// 동글동글 보송한 원형 눈송이: 64x64 캔버스에 중심 0~20%만 또렷한 흰색으로 두고,
// 20%~100%는 아주 부드럽게 퍼지며 사라지는 원을 그려 텍스처로 쓴다(딱딱한 원판·점처럼 보이지 않게).
function createFlakeTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.2, 'rgba(255, 255, 255, 0.9)');
  gradient.addColorStop(0.4, 'rgba(250, 253, 255, 0.55)');
  gradient.addColorStop(0.62, 'rgba(241, 248, 255, 0.24)');
  gradient.addColorStop(0.84, 'rgba(236, 244, 255, 0.07)');
  gradient.addColorStop(1, 'rgba(234, 243, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

// 하트 모양 눈: 64x64 캔버스에 베지어 곡선으로 위 두 봉우리와 아래 뾰족한 끝이 또렷한 도톰한 하트를 그리고,
// 바깥은 핑크빛으로 살짝 번지고 안쪽은 밝은 흰색인 보송한 하트로 만든다(여백을 줄여 캔버스를 꽉 채운다).
function createHeartTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  function heartPath() {
    const r = size * 0.46; // 하트 크기(반지름 기준)
    ctx.beginPath();
    ctx.moveTo(0, r * 0.45);                                                          // 아래 뾰족한 끝
    ctx.bezierCurveTo(r * 0.12, r * 0.2, r * 0.6, r * 0.26, r * 0.6, -r * 0.14);      // 오른쪽 아래 → 오른쪽 볼
    ctx.bezierCurveTo(r * 0.6, -r * 0.52, r * 0.14, -r * 0.56, 0, -r * 0.26);         // 오른쪽 볼 → 가운데 골
    ctx.bezierCurveTo(-r * 0.14, -r * 0.56, -r * 0.6, -r * 0.52, -r * 0.6, -r * 0.14); // 왼쪽 볼
    ctx.bezierCurveTo(-r * 0.6, r * 0.26, -r * 0.12, r * 0.2, 0, r * 0.45);           // 왼쪽 아래 → 아래 뾰족한 끝
    ctx.closePath();
  }

  function drawHeart(scale, fill, blur) {
    ctx.save();
    ctx.translate(size / 2, size / 2 + size * 0.02);
    ctx.scale(scale, scale);
    heartPath();
    ctx.shadowColor = 'rgba(255, 226, 241, 0.85)'; // 테두리만 살짝 번지게
    ctx.shadowBlur = blur;
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
  }

  drawHeart(1, 'rgba(255, 231, 243, 0.95)', 3);    // 도톰한 핑크 하트(윤곽 유지)
  drawHeart(0.8, 'rgba(255, 248, 252, 0.98)', 1.5); // 밝은 흰 안쪽
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function createLayer(scene, random, texture, { count, size, speed, spread, opacity, color = 0xf4f8ff, heart = false }) {
  const flakes = Array.from({ length: count }, () => ({
    x: (random() * 2 - 1) * spread,
    z: (random() * 2 - 1) * spread,
    y: random() * HEIGHT,
    speed: speed * (0.75 + random() * 0.5),
    sway: random() * Math.PI * 2,        // 좌우로 흔들리는 시작 위치
    swaySpeed: 0.6 + random() * 0.8,     // 흔들리는 빠르기
    swaySize: 0.5 + random() * 0.7,      // 흔들리는 폭
    wind: 0.7 + random() * 0.6,          // 바람에 밀리는 정도(눈마다 조금씩 다르게)
  }));
  const positions = new Float32Array(count * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color, size, map: texture, sizeAttenuation: true,
    transparent: true, opacity, depthWrite: false, alphaTest: 0.01,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false; // 눈을 끄고 켜도 위치를 이어서 계산한다
  points.visible = false;
  const layer = { flakes, positions, geometry, material, points, spread, opacity, shader: null };
  // 하트는 가까이 오면 점 크기가 얼굴만 하게 커진다. 점 크기에 화면 기준 상한을 둬서 보통 크기로 보이게 한다.
  if (heart) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.heartMaxPointSize = { value: 64 };
      shader.vertexShader = `uniform float heartMaxPointSize;\n${shader.vertexShader}`.replace(
        '#include <clipping_planes_vertex>',
        'gl_PointSize = min(gl_PointSize, heartMaxPointSize);\n#include <clipping_planes_vertex>',
      );
      layer.shader = shader;
    };
  }
  scene.add(points);
  return layer;
}

export function addSnow(scene) {
  const random = seededRandom(97);
  const flakeTexture = createFlakeTexture();
  const heartTexture = createHeartTexture();
  const layers = LAYERS.map((shape) => createLayer(scene, random, shape.heart ? heartTexture : flakeTexture, shape));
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
      flakeTexture.dispose();
      heartTexture.dispose();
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
      // 움직임 줄이기에서도 멈추지 않고 잔잔히 내리게 한다(속도·흔들림만 0.45배).
      const motion = reducedMotion ? REDUCED_MOTION_SCALE : 1;
      for (const layer of layers) {
        const { flakes, positions, geometry, material, spread, opacity, shader } = layer;
        // 하트가 화면을 덮을 만큼 커지지 않도록 점 크기 상한을 지금 화면 크기에 맞춰 준다.
        if (shader) {
          const shortest = Math.min(window.innerWidth || 900, window.innerHeight || 700);
          shader.uniforms.heartMaxPointSize.value = Math.max(40, shortest * HEART_MAX_SCREEN) * (window.devicePixelRatio || 1);
        }
        for (let i = 0; i < flakes.length; i += 1) {
          const flake = flakes[i];
          // 수직 낙하 + 은은한 대각선 바람. 바닥·옆 경계를 벗어나면 반대쪽에서 다시 들어온다.
          flake.y -= flake.speed * motion * delta;
          if (flake.y < 0) flake.y += HEIGHT;
          flake.x += WIND_X * flake.wind * motion * delta;
          if (flake.x > spread) flake.x -= spread * 2;
          else if (flake.x < -spread) flake.x += spread * 2;
          // 개별 사인파로 좌우로 살랑살랑 흔들리며 내린다(눈마다 위상·빠르기가 달라 서로 엇갈린다).
          const sway = Math.sin(seconds * flake.swaySpeed * motion + flake.sway) * flake.swaySize;
          positions[i * 3] = focus.x + flake.x + sway;
          positions[i * 3 + 1] = flake.y + 0.2;
          positions[i * 3 + 2] = focus.z + flake.z;
        }
        geometry.attributes.position.needsUpdate = true;
        material.opacity = opacity;
      }
    },
  };
}
