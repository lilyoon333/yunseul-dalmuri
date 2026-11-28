// 연못: 달빛을 받는 물, 가장자리 돌, 달 그림자, 반짝이는 윤슬.
import * as THREE from '../../vendor/three/three.module.js';
import { POND } from '../village-layout.js';
import { buildRocks } from '../village-scatter.js';
import { seededRandom } from '../random.js';
import { lowpoly, makeInstanced } from './instancing.js';

const flat = (geometry) => geometry.rotateX(-Math.PI / 2);

function water() {
  const mesh = new THREE.Mesh(
    flat(new THREE.CircleGeometry(POND.radius, 56)),
    new THREE.MeshPhongMaterial({ color: 0x2e5c9e, emissive: 0x10305e, specular: 0xaec4ff, shininess: 80 }),
  );
  mesh.position.set(POND.x, 0.04, POND.z);
  return mesh;
}

function rim() {
  const mesh = new THREE.Mesh(flat(new THREE.RingGeometry(POND.radius - 0.1, POND.radius + 0.8, 56)), lowpoly(0x6b7a63));
  mesh.position.set(POND.x, 0.025, POND.z);
  return mesh;
}

// 달이 있는 쪽(-x, -z)에 길쭉하게 비치는 달 그림자
function moonReflection() {
  const mesh = new THREE.Mesh(
    flat(new THREE.CircleGeometry(1, 32)),
    new THREE.MeshBasicMaterial({ color: 0xf6efd0, transparent: true, opacity: 0.5, depthWrite: false }),
  );
  mesh.scale.set(2.2, 1, 0.9);
  mesh.position.set(POND.x - 1.8, 0.06, POND.z - 2.6);
  return mesh;
}

// 윤슬: 물 위 곳곳에서 번갈아 반짝이는 금빛 점. 두 무리가 번갈아 깜빡인다.
function sparkles(seed, phase) {
  const random = seededRandom(seed);
  const positions = new Float32Array(30 * 3);
  for (let i = 0; i < 30; i += 1) {
    const angle = random() * Math.PI * 2;
    const distance = Math.sqrt(random()) * (POND.radius - 0.5);
    positions.set([POND.x + Math.cos(angle) * distance, 0.09, POND.z + Math.sin(angle) * distance], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({ color: 0xf3d58f, size: 5, sizeAttenuation: false, transparent: true, opacity: 0.8, depthWrite: false });
  return { points: new THREE.Points(geometry, material), phase };
}

function rocks() {
  const items = buildRocks().map((rock) => ({ x: rock.x, y: rock.size * 0.35, z: rock.z, turn: rock.turn, scale: [rock.size, rock.size * 0.7, rock.size] }));
  return makeInstanced(new THREE.DodecahedronGeometry(1, 0), lowpoly(0x7d8794), items);
}

const RIPPLE_SECONDS = 1.8;
const MAX_RIPPLES = 4;

// 눌렀을 때 퍼지는 물결: 고리 둘이 시간차를 두고 커지며 사라지고, 윤슬 점이 잠깐 반짝인다. 소리·진동은 없다(spec R16).
function createRipple() {
  const rings = [0, 0.3].map((delay) => ({
    delay,
    mesh: new THREE.Mesh(
      flat(new THREE.RingGeometry(0.9, 1, 40)),
      new THREE.MeshBasicMaterial({ color: 0xcfe3ff, transparent: true, opacity: 0, depthWrite: false }),
    ),
  }));
  const spots = new Float32Array(8 * 3);
  const glints = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(spots, 3)),
    new THREE.PointsMaterial({ color: 0xfff0b0, size: 6, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false }),
  );
  const group = new THREE.Group();
  group.add(...rings.map((ring) => ring.mesh), glints);
  group.visible = false;
  return { group, rings, glints, spots, born: -Infinity };
}

export function addPond(scene) {
  const groups = [sparkles(5, 0), sparkles(9, Math.PI)];
  const ripples = Array.from({ length: MAX_RIPPLES }, createRipple);
  let next = 0;
  let now = 0;
  scene.add(water(), rim(), moonReflection(), rocks(), ...groups.map((group) => group.points), ...ripples.map((ripple) => ripple.group));
  return {
    // (x, z)에서 물결이 퍼진다. 여러 번 눌러도 동시에 MAX_RIPPLES개까지만 보인다.
    ripple(x, z) {
      const ripple = ripples[next];
      next = (next + 1) % MAX_RIPPLES;
      ripple.born = now;
      ripple.group.position.set(x, 0.1, z);
      for (let i = 0; i < 8; i += 1) {
        const angle = (i / 8) * Math.PI * 2;
        const reach = 0.3 + ((i * 37) % 10) / 10 * 0.9; // 점이 고르게 흩어지도록 정해진 값으로 퍼뜨린다
        ripple.spots.set([Math.cos(angle) * reach, 0, Math.sin(angle) * reach], i * 3);
      }
      ripple.glints.geometry.attributes.position.needsUpdate = true;
    },
    update(seconds, reducedMotion) {
      now = seconds;
      for (const { points, phase } of groups) {
        points.material.opacity = reducedMotion ? 0.7 : 0.45 + 0.45 * Math.sin(seconds * 2.2 + phase);
      }
      for (const ripple of ripples) {
        const age = seconds - ripple.born;
        ripple.group.visible = age >= 0 && age < RIPPLE_SECONDS;
        if (!ripple.group.visible) continue;
        ripple.rings.forEach(({ delay, mesh }) => {
          const k = Math.min(1, Math.max(0, (age - delay) / (RIPPLE_SECONDS - delay)));
          mesh.scale.setScalar(reducedMotion ? 1.6 : 0.3 + k * 2.6);
          mesh.material.opacity = k > 0 ? 0.75 * (1 - k) : 0;
        });
        ripple.glints.material.opacity = Math.max(0, 1 - age / 1.2);
      }
    },
  };
}
