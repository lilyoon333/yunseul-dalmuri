// 달빛 우체통: 입구 길가의 작은 우체통. 눌러 보면 지친 마음을 다독이는 한 마디를 꺼내 준다.
// 은은한 달빛 빛무리를 둘러 밤에도 눈에 띄게 한다(조명이 아니라 스스로 밝은 재질).
import * as THREE from '../../vendor/three/three.module.js';
import { MAILBOX } from '../village-layout.js';
import { lowpoly } from './instancing.js';

export function addMailbox(scene) {
  const group = new THREE.Group();
  group.position.set(MAILBOX.x, 0, MAILBOX.z);
  group.rotation.y = MAILBOX.facing; // 문이 마을(광장) 쪽을 본다

  // 기둥
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 1.02, 7), lowpoly(0x6b4a32));
  post.position.y = 0.5;
  // 몸통과 둥근 지붕
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.4, 0.4), lowpoly(0xece0c6, { emissive: 0x2a2517 }));
  body.position.y = 1.2;
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.62, 14), lowpoly(0xd8c9a8, { emissive: 0x241f12 }));
  roof.rotation.z = Math.PI / 2;
  roof.position.y = 1.4;
  // 편지를 넣는 틈과 달 도장
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.035, 0.02), lowpoly(0x2a2418));
  slot.position.set(0, 1.3, 0.205);
  const stamp = new THREE.Mesh(new THREE.CircleGeometry(0.075, 16), new THREE.MeshBasicMaterial({ color: 0xf3d58f }));
  stamp.position.set(-0.17, 1.13, 0.202);
  // 깃발(편지가 들어 있다는 표시 대신 달빛 깃발)
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.14), lowpoly(0xd98a6a, { emissive: 0x3a1a10 }));
  flag.position.set(0.315, 1.34, 0);
  // 빛무리
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(0.85, 14, 10),
    new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  halo.position.y = 1.2;
  group.add(post, body, roof, slot, stamp, flag, halo);
  scene.add(group);

  return {
    // 달빛이 아주 천천히 숨 쉬듯 밝아진다
    update(seconds, reducedMotion) {
      halo.material.opacity = reducedMotion ? 0.1 : 0.08 + 0.04 * Math.sin(seconds * 0.9);
    },
  };
}
