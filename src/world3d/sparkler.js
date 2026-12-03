// 손에 쥐는 작은 스파클라: 켜면 동물 손에 가느다란 막대가 들리고, 끝에서 황금빛 불꽃 입자가
// 타닥타닥 피어오른다. 10초 남짓 타고 저절로 꺼진다. 동물 그룹에 붙어 같이 움직인다.
import * as THREE from '../../vendor/three/three.module.js';

const BURN_SECONDS = 10.5;
const COUNT = 96;
const STICK = 0.56;

const stickMaterial = new THREE.MeshLambertMaterial({ color: 0x8b7052 });
const stickGeometry = new THREE.CylinderGeometry(0.013, 0.016, STICK, 6);

const gold = new THREE.Color(0xfff0b8);
const amber = new THREE.Color(0xffa53d);
const ember = new THREE.Color(0x8a3a10);

export function createSparkler() {
  const group = new THREE.Group();
  group.position.set(0.46, 0.7, 0.3); // 오른쪽 앞발 옆
  group.rotation.set(-0.22, 0, -0.38); // 손에서 바깥 위로 비스듬히
  group.visible = false;

  const stick = new THREE.Mesh(stickGeometry, stickMaterial);
  stick.position.y = STICK / 2;
  group.add(stick);

  const positions = new Float32Array(COUNT * 3);
  const colors = new Float32Array(COUNT * 3);
  positions.fill(-100); // 처음에는 화면 밖에 둔다
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setDrawRange(0, COUNT);
  const material = new THREE.PointsMaterial({
    size: 5.5, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.95,
    depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  group.add(points);

  const sparks = Array.from({ length: COUNT }, () => ({ life: 0, age: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }));
  const color = new THREE.Color();
  let lit = false;
  let litAt = 0;
  let cursor = 0;
  let spawnAccum = 0;
  let now = 0;

  function spawn() {
    const spark = sparks[cursor];
    cursor = (cursor + 1) % COUNT;
    const angle = Math.random() * Math.PI * 2;
    const spread = 0.5 + Math.random() * 1.1;
    spark.x = (Math.random() - 0.5) * 0.03;
    spark.y = STICK + 0.01;
    spark.z = (Math.random() - 0.5) * 0.03;
    spark.vx = Math.cos(angle) * spread * 0.35;
    spark.vy = 0.55 + Math.random() * 1.25;
    spark.vz = Math.sin(angle) * spread * 0.35;
    spark.life = 0.45 + Math.random() * 0.65;
    spark.age = 0;
  }

  return {
    group,
    ignite(seconds) {
      lit = true;
      litAt = seconds;
      group.visible = true;
      spawnAccum = 0;
      for (const spark of sparks) spark.age = spark.life; // 이전 불꽃은 지운다
    },
    extinguish() {
      lit = false;
    },
    isLit: () => lit,
    update(deltaSeconds, seconds, reducedMotion) {
      now = seconds;
      if (lit && seconds - litAt >= BURN_SECONDS) lit = false; // 다 타면 저절로 꺼진다
      if (lit) {
        spawnAccum += deltaSeconds * (reducedMotion ? 26 : 78);
        while (spawnAccum >= 1) {
          spawnAccum -= 1;
          spawn();
        }
      }
      let alive = 0;
      sparks.forEach((spark, index) => {
        if (spark.age >= spark.life) {
          if (positions[index * 3 + 1] !== -100) {
            positions[index * 3] = 0;
            positions[index * 3 + 1] = -100;
            positions[index * 3 + 2] = 0;
          }
          return;
        }
        alive += 1;
        spark.age += deltaSeconds;
        spark.vy -= 2.4 * deltaSeconds; // 살짝 떨어지며 흩어진다
        spark.vx *= 1 - 1.4 * deltaSeconds;
        spark.vz *= 1 - 1.4 * deltaSeconds;
        spark.x += spark.vx * deltaSeconds;
        spark.y += spark.vy * deltaSeconds;
        spark.z += spark.vz * deltaSeconds;
        positions[index * 3] = spark.x;
        positions[index * 3 + 1] = spark.y;
        positions[index * 3 + 2] = spark.z;
        const t = Math.min(1, spark.age / spark.life);
        color.copy(gold).lerp(amber, Math.min(1, t * 1.6)).lerp(ember, Math.max(0, t - 0.55) / 0.45);
        colors[index * 3] = color.r;
        colors[index * 3 + 1] = color.g;
        colors[index * 3 + 2] = color.b;
      });
      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.color.needsUpdate = true;
      material.opacity = reducedMotion ? 0.9 : 0.8 + Math.sin(now * 22) * 0.15;
      if (!lit && alive === 0) group.visible = false;
    },
    dispose: () => {
      geometry.dispose();
      material.dispose();
    },
  };
}
