// 달밤 조명: 하늘빛과 땅빛이 섞인 은은한 빛 + 달에서 오는 푸른 빛.
import * as THREE from '../../vendor/three/three.module.js';
import { MOON_DIRECTION } from './sky.js';

export function addLights(scene) {
  scene.add(new THREE.HemisphereLight(0x7f95d8, 0x1d2c3d, 2.4));
  const moonlight = new THREE.DirectionalLight(0xcfd8ff, 1.8);
  moonlight.position.copy(MOON_DIRECTION).multiplyScalar(50);
  scene.add(moonlight);
}
