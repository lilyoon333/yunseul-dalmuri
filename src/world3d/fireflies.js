// 반딧불이: 숲 가장자리와 연못 위를 천천히 떠다니는 작은 연노랑·연두빛. 
// 캐릭터가 가까이 오면 주변으로 모여들어 둥실둥실 감싸며 더 밝게 반짝인다.
// 움직임 줄이기를 켜면 제자리에서 깜빡이기만 한다.
import * as THREE from '../../vendor/three/three.module.js';
import { POND, PLAZA } from '../village-layout.js';
import { seededRandom } from '../random.js';

const COUNT = 54;
const GATHER_RADIUS = 9;   // 이 거리 안에 들어오면 반딧불이가 모여든다
const DIM = new THREE.Color(0x8a8a52);
const BRIGHT = new THREE.Color(0xfff3a8);
const LEAFY = new THREE.Color(0xbfe98a);

export function addFireflies(scene) {
  const random = seededRandom(61);
  const home = Array.from({ length: COUNT }, (_, i) => {
    const roll = random();
    let center;
    if (roll < 0.55) center = POND;
    else if (roll < 0.7) center = PLAZA;
    else center = null; // 숲 가장자리(마을 바깥 고리)
    const angle = random() * Math.PI * 2;
    if (center) {
      const distance = 2 + random() * (center === POND ? 8 : 6);
      return {
        x: center.x + Math.cos(angle) * distance, y: 0.8 + random() * 1.7,
        z: center.z + Math.sin(angle) * distance, phase: random() * 6.28, leafy: i % 3 === 0,
      };
    }
    const ring = 15 + random() * 7;
    return {
      x: Math.cos(angle) * ring, y: 0.9 + random() * 2.1,
      z: Math.sin(angle) * ring, phase: random() * 6.28, leafy: i % 3 === 0,
    };
  });

  const positions = new Float32Array(COUNT * 3);
  const colors = new Float32Array(COUNT * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    color: 0xffffff, vertexColors: true, size: 5, sizeAttenuation: false,
    transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  scene.add(new THREE.Points(geometry, material));

  const color = new THREE.Color();
  let gather = 0; // 내 주변에 모인 정도(0~1): 몸을 감싸는 밝기

  return {
    update(seconds, reducedMotion, rig, me) {
      let near = 0; // 이번 장면에 가까이 있는 반딧불이 수(감싸는 빛의 세기)
      home.forEach((spot, i) => {
        const dx = me ? me.x - spot.x : 99;
        const dz = me ? me.z - spot.z : 99;
        const distance = Math.hypot(dx, dz);
        const pull = me && !reducedMotion ? Math.max(0, Math.min(1, (GATHER_RADIUS - distance) / 5.5)) : 0;
        if (pull > 0.2) near += 1;
        const driftX = reducedMotion ? 0 : Math.sin(seconds * 0.4 + spot.phase) * 0.8;
        const driftY = reducedMotion ? 0 : Math.sin(seconds * 0.7 + spot.phase * 2) * 0.35;
        const driftZ = reducedMotion ? 0 : Math.cos(seconds * 0.35 + spot.phase) * 0.8;
        // 가까이 오면 캐릭터 둘레를 천천히 도는 자리로 모여든다
        const orbitAngle = seconds * 0.55 + spot.phase + i * 0.7;
        const orbitRadius = 1.0 + (i % 5) * 0.24;
        const targetX = me ? me.x + Math.cos(orbitAngle) * orbitRadius : 0;
        const targetZ = me ? me.z + Math.sin(orbitAngle) * orbitRadius : 0;
        const targetY = 0.95 + Math.sin(seconds * 1.1 + spot.phase) * 0.28;
        const x = (spot.x + driftX) * (1 - pull) + targetX * pull;
        const y = (spot.y + driftY) * (1 - pull) + targetY * pull;
        const z = (spot.z + driftZ) * (1 - pull) + targetZ * pull;
        positions.set([x, y, z], i * 3);

        // 멀리 있으면 은은하게, 가까이 오면 따뜻하고 밝게(연두빛 반딧불이는 살짝 다르게)
        const twinkle = reducedMotion ? 0.85 : 0.72 + 0.28 * Math.sin(seconds * 1.6 + spot.phase * 3);
        const glow = Math.min(1, (reducedMotion ? 0.35 : 0.3) + twinkle * 0.35 + pull * 0.65);
        color.copy(DIM).lerp(spot.leafy ? LEAFY : BRIGHT, glow);
        colors.set([color.r, color.g, color.b], i * 3);
      });
      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.color.needsUpdate = true;
      const target = Math.min(1, near / 14);
      gather += (target - gather) * (reducedMotion ? 1 : 0.12);
      material.size = 5 + gather * 1.6;
      material.opacity = 0.85 + gather * 0.12;
    },
  };
}
