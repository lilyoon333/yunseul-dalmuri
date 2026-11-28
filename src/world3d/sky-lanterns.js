// 띄운 등불(spec R23): 연못가에서 손을 떠난 등불이 서서히 밝아지며 떠올라 일정 시간 뒤 사라진다. 내 화면에만 보인다.
import * as THREE from '../../vendor/three/three.module.js';
import { lanternState, LANTERN_LIFE, MAX_LANTERNS } from '../pond-interact.js';

const START_HEIGHT = 0.9;

export function addSkyLanterns(scene) {
  const bodyGeometry = new THREE.BoxGeometry(0.42, 0.56, 0.42);
  const haloGeometry = new THREE.SphereGeometry(0.62, 12, 8);
  const floating = []; // { group, born, x, z, body, halo }
  let now = 0;

  function remove(item) {
    scene.remove(item.group);
    item.body.material.dispose();
    item.halo.material.dispose();
  }

  return {
    // 내 동물 위치(x, z)에서 등불을 띄운다. 이미 MAX_LANTERNS개면 가장 오래된 것이 먼저 사라진다.
    float(x, z) {
      if (floating.length >= MAX_LANTERNS) remove(floating.shift());
      const body = new THREE.Mesh(bodyGeometry, new THREE.MeshBasicMaterial({ color: 0xffc766, transparent: true, opacity: 0 }));
      const halo = new THREE.Mesh(haloGeometry, new THREE.MeshBasicMaterial({ color: 0xffa94d, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
      const group = new THREE.Group();
      group.add(body, halo);
      group.position.set(x, START_HEIGHT, z);
      scene.add(group);
      floating.push({ group, born: now, x, z, body, halo });
    },
    update(seconds, reducedMotion) {
      now = seconds;
      for (let i = floating.length - 1; i >= 0; i -= 1) {
        const item = floating[i];
        const age = seconds - item.born;
        if (age >= LANTERN_LIFE) {
          remove(item);
          floating.splice(i, 1);
          continue;
        }
        const { height, sway, opacity } = lanternState(age);
        item.group.position.set(item.x + (reducedMotion ? 0 : sway), START_HEIGHT + height, item.z);
        item.body.material.opacity = opacity * 0.95;
        item.halo.material.opacity = opacity * 0.3;
      }
    },
    count: () => floating.length,
  };
}
