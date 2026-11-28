// 모임터(spec R30): 돌로 두른 모닥불과 그 둘레의 통나무 자리 10개. 불꽃은 일렁이고 따뜻한 빛이 둘레를 비춘다.
import * as THREE from '../../vendor/three/three.module.js';
import { MEETING, MEETING_SEATS } from '../village-layout.js';
import { lowpoly } from './instancing.js';

const LOG_LENGTH = 1.15;
const FLAME_COLORS = [0xffb347, 0xff8a3d, 0xffd77a];

function stoneRing() {
  const group = new THREE.Group();
  const stone = lowpoly(0x7d8794);
  for (let i = 0; i < 10; i += 1) {
    const angle = (i / 10) * Math.PI * 2;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24 + (i % 3) * 0.04, 0), stone);
    rock.position.set(Math.sin(angle) * 0.78, 0.14, Math.cos(angle) * 0.78);
    rock.rotation.set(i, i * 2, 0);
    group.add(rock);
  }
  const ash = new THREE.Mesh(new THREE.CircleGeometry(0.62, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2a2220 }));
  ash.position.y = 0.04;
  group.add(ash);
  return group;
}

function flames() {
  return FLAME_COLORS.map((color, i) => {
    const mesh = new THREE.Mesh(
      new THREE.ConeGeometry(0.34 - i * 0.07, 1.05 - i * 0.12, 7),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92 - i * 0.1 }),
    );
    mesh.position.y = 0.55 + i * 0.05;
    mesh.userData = { phase: i * 2.1, base: 1 - i * 0.12 };
    return mesh;
  });
}

// 통나무 자리: 가운데를 바라보는 방향(facing)에 수직으로 누운 통나무
function seats() {
  const wood = lowpoly(0x6b4a32);
  const end = lowpoly(0x9a7752);
  return MEETING_SEATS.map((seat) => {
    const group = new THREE.Group();
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, LOG_LENGTH, 9).rotateZ(Math.PI / 2), wood);
    const left = new THREE.Mesh(new THREE.CircleGeometry(0.26, 9).rotateY(-Math.PI / 2), end);
    const right = new THREE.Mesh(new THREE.CircleGeometry(0.26, 9).rotateY(Math.PI / 2), end);
    left.position.x = -LOG_LENGTH / 2 - 0.005;
    right.position.x = LOG_LENGTH / 2 + 0.005;
    group.add(log, left, right);
    group.position.set(seat.x, 0.28, seat.z);
    group.rotation.y = seat.facing;
    return group;
  });
}

export function addMeeting(scene) {
  const fire = new THREE.Group();
  fire.position.set(MEETING.x, 0, MEETING.z);
  const flameMeshes = flames();
  fire.add(stoneRing(), ...flameMeshes);
  const light = new THREE.PointLight(0xffa14a, 9, 11, 1.4);
  light.position.set(0, 1.4, 0);
  fire.add(light);
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 14, 10),
    new THREE.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  glow.position.y = 0.8;
  fire.add(glow);
  scene.add(fire, ...seats());

  // 불멍: 불이 조금 더 크고 포근하게 비춘다(켜고 끌 때 부드럽게 바뀐다)
  let cozy = 0;
  let cozyTarget = 0;

  return {
    setCozy(on) {
      cozyTarget = on ? 1 : 0;
    },
    update(seconds, reducedMotion) {
      cozy += (cozyTarget - cozy) * (reducedMotion ? 1 : 0.05);
      flameMeshes.forEach((flame) => {
        const { phase, base } = flame.userData;
        const flicker = reducedMotion ? 1 : 1 + Math.sin(seconds * 7 + phase) * 0.12 + Math.sin(seconds * 13 + phase * 2) * 0.06;
        const warm = 1 + cozy * 0.22;
        flame.scale.set(warm / Math.sqrt(flicker), flicker * base * warm, warm / Math.sqrt(flicker));
      });
      const flickerLight = reducedMotion ? 0 : Math.sin(seconds * 9) * 1 + Math.sin(seconds * 17) * 0.5;
      light.intensity = 8 + flickerLight + cozy * 7;
      glow.material.opacity = (reducedMotion ? 0.16 : 0.14 + Math.sin(seconds * 5) * 0.03) + cozy * 0.14;
      glow.scale.setScalar(1 + cozy * 0.3);
    },
  };
}
