// 3D 동물 한 마리: 합쳐 그린 몸 + 움직이는 발 둘 + 바닥 그림자. 앞은 +z.
import * as THREE from '../../vendor/three/three.module.js';
import { animalBlueprint } from './animal-parts.js';
import { mergeParts } from './merge.js';

const bodyMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });
const shadowMaterial = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false });
const footGeometry = new THREE.SphereGeometry(1, 10, 8).scale(0.14, 0.09, 0.2);
const shadowGeometry = new THREE.CircleGeometry(0.5, 20).rotateX(-Math.PI / 2);

// options: 동물 모양의 변형(예: { slim: true }). 없으면 기본 모양 그대로다.
export function createAnimal(animalId, options) {
  const blueprint = animalBlueprint(animalId, options);
  if (!blueprint) return null;

  const group = new THREE.Group();
  const body = new THREE.Mesh(mergeParts(blueprint.parts), bodyMaterial);
  const footMaterial = new THREE.MeshLambertMaterial({ color: blueprint.feet });
  const feet = [-1, 1].map((side) => {
    const foot = new THREE.Mesh(footGeometry, footMaterial);
    foot.position.set(side * 0.2, 0.09, 0.12);
    return foot;
  });
  const shadow = new THREE.Mesh(shadowGeometry, shadowMaterial);
  shadow.position.y = 0.03;
  group.add(shadow, body, ...feet);

  // phase: 걸음 위상(걸을수록 커진다), moving: 걷는 중인지, seconds: 숨쉬기용 시간,
  // sitting: 앉아 있는지, breath: 쉬는 중 숨쉬기 정도(0~1, 없으면 null),
  // airborne: 점프로 떠 있는지, running: 뛰는 중인지, bow: 인사로 고개를 숙인 정도(0~1),
  // sip: 음료를 입 쪽으로 올린 정도(0~1, 살짝 기대는 자세), nod: 마시며 고개를 까딱인 각도
  function pose({ phase, moving, seconds, reducedMotion, sitting = false, breath = null, airborne = false, running = false, bow = 0, sip = 0, nod = 0 }) {
    if (sitting) {
      body.position.y = 0;
      body.rotation.set(-0.1, 0, 0); // 뒤로 살짝 기대 앉는다
      feet[0].position.set(-0.22, 0.12, 0.4);
      feet[1].position.set(0.22, 0.12, 0.4);
      const rise = breath === null ? Math.sin(seconds * 1.6) * 0.015 : breath * 0.05;
      body.scale.y = 1 + (reducedMotion && breath === null ? 0 : rise);
      return;
    }
    feet[0].position.x = -0.2;
    feet[1].position.x = 0.2;
    if (airborne) { // 점프 중: 발을 모으고 몸을 살짝 길게 늘인다
      body.position.y = 0.02;
      body.rotation.set(0, 0, 0);
      body.scale.y = 1.06;
      feet[0].position.set(-0.2, 0.2, 0.06);
      feet[1].position.set(0.2, 0.2, 0.06);
      return;
    }
    const active = moving && !reducedMotion;
    const sprint = running && active; // 뛸 때는 몸을 앞으로 숙이고 발을 더 크게 내딛는다
    body.rotation.x = (sprint ? 0.12 : 0) + bow * 0.6 - sip * 0.16 + nod;
    const swing = active ? Math.sin(phase) : 0;
    const reach = sprint ? 0.26 : 0.16;
    body.position.y = active ? Math.abs(Math.sin(phase)) * (sprint ? 0.1 : 0.07) : 0;
    body.rotation.z = swing * 0.05;
    feet[0].position.z = 0.12 + swing * reach;
    feet[1].position.z = 0.12 - swing * reach;
    feet[0].position.y = 0.09 + Math.max(0, Math.cos(phase)) * (active ? 0.05 : 0);
    feet[1].position.y = 0.09 + Math.max(0, -Math.cos(phase)) * (active ? 0.05 : 0);
    const breathe = moving || reducedMotion ? 1 : 1 + Math.sin(seconds * 1.6) * 0.015;
    body.scale.y = breathe;
  }

  return { group, pose, dispose: () => { body.geometry.dispose(); footMaterial.dispose(); } };
}
