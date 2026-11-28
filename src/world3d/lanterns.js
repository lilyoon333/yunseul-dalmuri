// 길가 등불. 등은 조명이 아니라 스스로 밝은 재질(폰 부담이 적다)과 부드러운 빛무리로 표현한다.
import * as THREE from '../../vendor/three/three.module.js';
import { LANTERNS } from '../village-layout.js';
import { lowpoly, makeInstanced } from './instancing.js';

export function addLanterns(scene) {
  const poles = LANTERNS.map((l) => ({ x: l.x, y: 0.95, z: l.z }));
  const lamps = LANTERNS.map((l) => ({ x: l.x, y: 1.98, z: l.z }));
  const caps = LANTERNS.map((l) => ({ x: l.x, y: 2.28, z: l.z }));
  const halos = LANTERNS.map((l) => ({ x: l.x, y: 1.98, z: l.z }));

  const halo = new THREE.MeshBasicMaterial({ color: 0xffc766, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending });
  scene.add(
    makeInstanced(new THREE.CylinderGeometry(0.05, 0.07, 1.9, 6), lowpoly(0x2d3340), poles),
    makeInstanced(new THREE.BoxGeometry(0.36, 0.42, 0.36), new THREE.MeshBasicMaterial({ color: 0xffd98a }), lamps),
    makeInstanced(new THREE.ConeGeometry(0.34, 0.22, 4), lowpoly(0x2d3340), caps),
    makeInstanced(new THREE.SphereGeometry(0.8, 12, 8), halo, halos),
  );
}
