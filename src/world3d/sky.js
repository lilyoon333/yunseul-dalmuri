// 달(하얀 포메라니안 얼굴), 달무리(달 둘레의 빛 테), 반짝이는 별, 별똥별. 모두 먼 곳에 있어서 카메라가 돌아도 가려지지 않는다.
import * as THREE from '../../vendor/three/three.module.js';
import { seededRandom } from '../random.js'; // 항상 같은 별 배치와 같은 털 모양이 되도록 씨앗이 있는 난수를 쓴다
import { shootingStar, SLOT_SECONDS } from '../shooting-star.js';

// 처음 카메라(yaw 0.5)가 바라보는 쪽의 낮은 하늘에 둬서, 마을에 들어서면 달이 바로 보이게 한다.
const MOON_POSITION = new THREE.Vector3(-56, 24, -82);
const MOON_RADIUS = 9;
const TRAIL_POINTS = 14;
const FUR = 0xfffcf3;

function glowingMaterial(opacity, blending = THREE.NormalBlending) {
  return new THREE.MeshBasicMaterial({
    color: 0xf6efd0, transparent: true, opacity, side: THREE.DoubleSide, fog: false, depthWrite: false, blending,
  });
}

const flat = (color) => new THREE.MeshBasicMaterial({ color, fog: false });
const onSurface = (x, y) => Math.sqrt(MOON_RADIUS ** 2 - x * x - y * y); // 달 표면에 닿는 z

function ball(material, position, scale, rotation = [0, 0, 0]) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.rotation.set(...rotation);
  return mesh;
}

function spike(material, position, scale, rotation) {
  const mesh = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 14), material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.rotation.set(...rotation);
  return mesh;
}

// 복슬복슬한 털: 달 둘레에 크기가 다른 하얀 털 뭉치를 둘러 가장자리가 구름처럼 둥글둥글해 보이게 한다.
function furRim() {
  const random = seededRandom(3);
  const fur = flat(FUR);
  return Array.from({ length: 26 }, (_, i) => {
    const angle = (i / 26) * Math.PI * 2;
    const size = 1.5 + random() * 0.8;
    return ball(fur, [Math.cos(angle) * (MOON_RADIUS - 0.2), Math.sin(angle) * (MOON_RADIUS - 0.2), -0.4], [size, size, size * 0.7]);
  });
}

// 포메라니안 얼굴. 하얀 털 위에서 보이도록 눈·코는 까맣게, 귀 안쪽·볼·혀는 연분홍으로 한다.
function pomeranianFace() {
  const ink = flat(0x2a2429);
  const fur = flat(FUR);
  const pink = flat(0xffc7d3);
  const parts = [
    // 작고 뾰족하게 선 귀
    spike(fur, [-4.6, 8.0, 0.8], [2.5, 4.6, 1.3], [0, 0, 0.3]),
    spike(fur, [4.6, 8.0, 0.8], [2.5, 4.6, 1.3], [0, 0, -0.3]),
    spike(pink, [-4.5, 7.7, 1.8], [1.3, 3.0, 0.7], [0, 0, 0.3]),
    spike(pink, [4.5, 7.7, 1.8], [1.3, 3.0, 0.7], [0, 0, -0.3]),
    // 볼 홍조
    ball(flat(0xffc4cc), [-5.6, -1.7, onSurface(-5.6, -1.7) - 0.1], [1.4, 0.9, 0.3]),
    ball(flat(0xffc4cc), [5.6, -1.7, onSurface(5.6, -1.7) - 0.1], [1.4, 0.9, 0.3]),
    // 주둥이(털보다 살짝 따뜻한 크림색), 코, 혀
    ball(flat(0xffeed8), [0, -2.3, onSurface(0, -2.3) + 0.2], [3.0, 2.2, 1.3]),
    ball(flat(0xf59aae), [0, -4.5, onSurface(0, -4.5) + 0.5], [0.9, 1.4, 0.45]),
    ball(ink, [0, -0.9, onSurface(0, -0.9) + 1.2], [1.25, 0.9, 0.85]),
    // 동그란 눈과 눈빛
    ball(ink, [-3.4, 1.9, onSurface(-3.4, 1.9) + 0.1], [0.95, 1.05, 0.6]),
    ball(ink, [3.4, 1.9, onSurface(3.4, 1.9) + 0.1], [0.95, 1.05, 0.6]),
    ball(flat(0xffffff), [-3.1, 2.4, onSurface(-3.1, 2.4) + 0.7], [0.3, 0.3, 0.2]),
    ball(flat(0xffffff), [3.7, 2.4, onSurface(3.7, 2.4) + 0.7], [0.3, 0.3, 0.2]),
  ];
  // 코에서 입으로 내려가는 선과 웃는 입
  const stroke = (position, size, rotation = [0, 0, 0]) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), ink);
    mesh.position.set(...position);
    mesh.rotation.set(...rotation);
    return mesh;
  };
  parts.push(
    stroke([0, -2.7, onSurface(0, -2.7) + 1.0], [0.2, 1.3, 0.18]),
    stroke([-0.8, -3.5, onSurface(0.8, -3.5) + 0.8], [1.5, 0.18, 0.18], [0, 0, -0.35]),
    stroke([0.8, -3.5, onSurface(0.8, -3.5) + 0.8], [1.5, 0.18, 0.18], [0, 0, 0.35]),
  );
  return parts;
}

function createMoon() {
  const group = new THREE.Group();
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(MOON_RADIUS, 28, 18),
    new THREE.MeshBasicMaterial({ color: FUR, fog: false }),
  );
  group.add(moon, ...furRim(), ...pomeranianFace());
  // 달무리: 가는 테 두 겹, 그 바깥으로 번지는 부드러운 빛 세 겹
  for (const [inner, outer, opacity] of [[13.2, 13.8, 0.38], [18.5, 19.1, 0.22]]) {
    group.add(new THREE.Mesh(new THREE.RingGeometry(inner, outer, 64), glowingMaterial(opacity)));
  }
  for (const [radius, opacity] of [[14.5, 0.14], [20, 0.09], [30, 0.05]]) {
    group.add(new THREE.Mesh(new THREE.CircleGeometry(radius, 48), glowingMaterial(opacity, THREE.AdditiveBlending)));
  }
  group.position.copy(MOON_POSITION);
  group.lookAt(0, 0, 0);
  return group;
}

// 별 한 무리. 낮은 하늘(화면에 보이는 띠)에 더 많이 놓는다.
function createStarGroup(count, seed, size) {
  const random = seededRandom(seed);
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const angle = random() * Math.PI * 2;
    const height = 0.04 + Math.pow(random(), 1.6) * 0.96;
    const radius = Math.sqrt(1 - height * height) * 150;
    positions.set([Math.cos(angle) * radius, height * 150, Math.sin(angle) * radius], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({ color: 0xf3efe6, size, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false });
  return new THREE.Points(geometry, material);
}

// 별똥별: 꼬리 점 14개를 덧칠 방식으로 그린다(꼬리로 갈수록 어두워 보인다).
function createShootingStar() {
  const positions = new Float32Array(TRAIL_POINTS * 3);
  const colors = new Float32Array(TRAIL_POINTS * 3);
  for (let i = 0; i < TRAIL_POINTS; i += 1) {
    const fade = Math.pow(1 - i / TRAIL_POINTS, 1.6);
    colors.set([fade, fade, fade * 0.9], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    size: 4.5, sizeAttenuation: false, vertexColors: true, transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.visible = false;
  points.frustumCulled = false;
  return { points, positions, geometry };
}

export const MOON_DIRECTION = MOON_POSITION.clone().normalize();

export function addSky(scene) {
  const starGroups = [
    { points: createStarGroup(340, 7, 2.2), phase: 0 },
    { points: createStarGroup(340, 19, 2.2), phase: 2.1 },
    { points: createStarGroup(40, 43, 4.2), phase: 4.2 }, // 크고 밝은 별
  ];
  const shooting = createShootingStar();
  scene.add(createMoon(), ...starGroups.map((group) => group.points), shooting.points);

  let slotSeen = -1;
  let slotYaw = 0;

  return {
    update(seconds, reducedMotion, rig) {
      for (const { points, phase } of starGroups) {
        points.material.opacity = reducedMotion ? 0.85 : 0.6 + 0.35 * Math.sin(seconds * 1.7 + phase);
      }
      if (reducedMotion) { // 움직임 줄이기: 별똥별은 나오지 않는다
        shooting.points.visible = false;
        return;
      }
      const slot = Math.floor(seconds / SLOT_SECONDS);
      if (slot !== slotSeen) {
        slotSeen = slot;
        slotYaw = rig?.yaw ?? 0.6;
      }
      const star = shootingStar(seconds, slotYaw);
      shooting.points.visible = Boolean(star);
      if (!star) return;
      star.trail.forEach((point, i) => shooting.positions.set([point.x, point.y, point.z], i * 3));
      shooting.geometry.attributes.position.needsUpdate = true;
      shooting.points.material.opacity = Math.sin(Math.PI * star.progress);
    },
  };
}
