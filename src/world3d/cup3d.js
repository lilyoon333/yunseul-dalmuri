// 손에 드는 따뜻한 음료 한 잔: 작은 종이컵과 컵 위로 피어오르는 김. 동물 그룹에 붙어 같이 움직인다.
import * as THREE from '../../vendor/three/three.module.js';
import { drinkAt, drinkById } from '../drinks.js';

const HAND = { x: 0.42, y: 0.76, z: 0.26 }; // 오른쪽 앞발 옆(몸 밖으로 조금 나오게)
const SCALE = 1.25;
const STEAM_COUNT = 5;

const cupMaterial = new THREE.MeshLambertMaterial({ color: 0xf3e6c8 });
const sleeveMaterial = new THREE.MeshLambertMaterial({ color: 0xb0794f });
const cupGeometry = new THREE.CylinderGeometry(0.1, 0.078, 0.19, 14);
const sleeveGeometry = new THREE.CylinderGeometry(0.102, 0.096, 0.08, 14);
const liquidGeometry = new THREE.CircleGeometry(0.086, 16).rotateX(-Math.PI / 2);

export function createCup() {
  const group = new THREE.Group();
  group.visible = false;
  group.position.set(HAND.x, HAND.y, HAND.z);
  group.rotation.z = -0.16;

  const body = new THREE.Mesh(cupGeometry, cupMaterial);
  const sleeve = new THREE.Mesh(sleeveGeometry, sleeveMaterial);
  sleeve.position.y = -0.012;
  const liquidMaterial = new THREE.MeshBasicMaterial({ color: 0x74432a });
  const liquid = new THREE.Mesh(liquidGeometry, liquidMaterial);
  liquid.position.y = 0.098;
  liquid.renderOrder = 2;

  const positions = new Float32Array(STEAM_COUNT * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: 0xfff6e0, size: 6, sizeAttenuation: false, transparent: true, opacity: 0.3, depthWrite: false,
  });
  const steam = new THREE.Points(geometry, material);
  steam.position.y = 0.11;

  group.add(body, sleeve, liquid, steam);
  group.scale.setScalar(SCALE);

  let drink = null; // 지금 든 음료(없으면 null)
  let shown = 0;    // 0(없음)~1(완전히 보임): 내려놓을 때 살짝 줄어들며 사라진다

  function set(id) {
    if (id === drink) return Boolean(id);
    drink = id ?? null;
    const item = drinkById(drink);
    if (item) {
      liquidMaterial.color.setHex(item.color);
      group.visible = true;
    }
    return Boolean(item);
  }

  function update(seconds, reducedMotion) {
    const target = drink ? 1 : 0;
    if (shown === target && target === 0) {
      group.visible = false;
      return;
    }
    if (shown !== target) {
      shown += (target - shown) * (reducedMotion ? 1 : 0.25);
      if (Math.abs(target - shown) < 0.02) shown = target;
      group.scale.setScalar(SCALE * (0.6 + shown * 0.4));
      group.visible = shown > 0.02;
    }
    if (!group.visible) return;
    // 김이 위로 피어오른다(움직임 줄이기를 켜면 잔잔하게)
    for (let i = 0; i < STEAM_COUNT; i += 1) {
      const rise = reducedMotion ? 0.18 + i * 0.04 : (seconds * 0.45 + i * 0.29) % 1;
      const sway = reducedMotion ? 0 : Math.sin(seconds * 1.7 + i * 1.3) * 0.035;
      positions.set([sway, 0.02 + rise * 0.42, 0.02 * Math.cos(seconds + i)], i * 3);
    }
    geometry.attributes.position.needsUpdate = true;
    material.opacity = (reducedMotion ? 0.24 : 0.2 + 0.12 * Math.sin(seconds * 2.2)) * shown;
  }

  return {
    group,
    set,
    get: () => drink,
    // 같은 방에서 받은 번호(1부터, 0은 없음)로 맞춘다
    setCode(code) { return set(drinkAt(code >= 1 ? code - 1 : -1)?.id ?? null); },
    update,
    // 기하·재질은 여러 잔이 함께 쓰는 것(모듈 공용)이라 여기서 지우지 않는다. 이 잔만의 것만 정리한다.
    dispose: () => { geometry.dispose(); material.dispose(); liquidMaterial.dispose(); },
  };
}
