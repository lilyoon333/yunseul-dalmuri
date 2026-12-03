// 윤슬 호수의 종이배: 달빛이 비치는 연못 위에 작은 종이배를 띄우면 물결을 따라 천천히 떠다닌다.
// 종이배는 접은 종이처럼 뾰족한 배 두 쪽과 세모 돛으로 만든다. 누를 때마다 한 척씩(최대 4척).
import * as THREE from '../../vendor/three/three.module.js';
import { POND } from '../village-layout.js';

const MAX_BOATS = 4;
const SPAWN_SECONDS = 0.9; // 물 위에 나타나며 커지는 시간
const WATER_Y = 0.075;

const paper = new THREE.MeshLambertMaterial({ color: 0xf7f2e4, emissive: 0x3b3a30, side: THREE.DoubleSide, flatShading: true });
const candleGeometry = new THREE.SphereGeometry(0.075, 8, 6);
const candleMaterial = new THREE.MeshBasicMaterial({ color: 0xffd489, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });

// 배의 아래 몸통: 가운데 용골과 양옆으로 벌어진 두 면
function hullGeometry() {
  const vertices = new Float32Array([
    0, 0.02, 0.44, // 0 용골 앞
    0, 0.02, -0.44, // 1 용골 뒤
    -0.32, 0.2, 0.44, // 2 왼쪽 앞
    -0.32, 0.2, -0.44, // 3 왼쪽 뒤
    0.32, 0.2, 0.44, // 4 오른쪽 앞
    0.32, 0.2, -0.44, // 5 오른쪽 뒤
  ]);
  const index = [0, 3, 2, 0, 1, 3, 0, 4, 5, 0, 5, 1, 0, 2, 4, 1, 5, 3];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

// 세모로 선 종이 돛
function sailGeometry() {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-0.23, 0.19, 0, 0.23, 0.19, 0, 0, 0.63, 0], 3));
  geometry.computeVertexNormals();
  return geometry;
}

const HULL = hullGeometry();
const SAIL = sailGeometry();

export function addPaperBoats(scene) {
  const boats = [];
  let now = 0;

  function remove(boat) {
    scene.remove(boat.group);
  }

  function launch() {
    if (boats.length >= MAX_BOATS) remove(boats.shift()); // 오래된 배부터 조용히 사라진다
    const group = new THREE.Group();
    const hull = new THREE.Mesh(HULL, paper);
    const sail = new THREE.Mesh(SAIL, paper);
    group.add(hull, sail);
    // 배 위의 작은 촛불: 밤 물 위에서도 종이배가 또렷하게 보인다
    const candle = new THREE.Mesh(candleGeometry, candleMaterial);
    candle.position.set(0, 0.3, 0);
    group.add(candle);
    group.scale.setScalar(0.001);
    scene.add(group);
    const boat = {
      group, born: now, last: now, angle: Math.random() * Math.PI * 2,
      radius: 2.2 + Math.random() * 2.3, // 연못 가운데에서 이만큼 떨어진 물길을 돈다
      speed: 0.028 + Math.random() * 0.022, phase: Math.random() * Math.PI * 2,
    };
    boats.push(boat);
    return true;
  }

  return {
    launch,
    count: () => boats.length,
    update(seconds, reducedMotion) {
      now = seconds;
      boats.forEach((boat) => {
        const age = seconds - boat.born;
        const step = Math.max(0, Math.min(0.1, seconds - boat.last)); // 탭이 멈쳤다 돌아와도 순간이동하지 않게
        boat.last = seconds;
        if (!reducedMotion) boat.angle += boat.speed * step; // 물길을 아주 천천히 돈다
        const angle = boat.angle;
        const x = POND.x + Math.cos(angle) * boat.radius;
        const z = POND.z + Math.sin(angle) * boat.radius;
        const bob = reducedMotion ? 0 : Math.sin(seconds * 1.15 + boat.phase) * 0.02;
        boat.group.position.set(x, WATER_Y + bob, z);
        // 나아가는 쪽을 바라보고, 물결에 맞춰 아주 조금 기운다
        boat.group.rotation.y = Math.atan2(-Math.sin(angle), Math.cos(angle));
        boat.group.rotation.z = reducedMotion ? 0 : Math.sin(seconds * 0.9 + boat.phase) * 0.07;
        const grow = Math.min(1, age / SPAWN_SECONDS);
        const eased = 1 - (1 - grow) * (1 - grow);
        boat.group.scale.setScalar(0.001 + eased * 1.25);
      });
    },
  };
}
