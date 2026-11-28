// 손에 드는 음료 한 잔: 따뜻한 음료는 종이컵에 김이 피어오르고, 아이스 음료는 얼음과 빨대가 있는 차가운 컵이다.
// 동물 그룹에 붙어 같이 움직인다.
import * as THREE from '../../vendor/three/three.module.js';
import { drinkAt, drinkById } from '../drinks.js';

const HAND = { x: 0.42, y: 0.76, z: 0.26 }; // 오른쪽 앞발 옆(몸 밖으로 조금 나오게)
const SCALE = 1.25;
const STEAM_COUNT = 5;
const ICE = [[-0.03, 0.02, 0.02], [0.035, 0.05, -0.015], [-0.005, 0.07, -0.04]];

// 여러 잔이 함께 쓰는 도형·재질(만들 때 한 번만)
const cupGeometry = new THREE.CylinderGeometry(0.1, 0.078, 0.19, 14);
const sleeveGeometry = new THREE.CylinderGeometry(0.102, 0.096, 0.08, 14);
const liquidGeometry = new THREE.CircleGeometry(0.086, 16).rotateX(-Math.PI / 2);
const cupMaterial = new THREE.MeshLambertMaterial({ color: 0xf3e6c8 });
const sleeveMaterial = new THREE.MeshLambertMaterial({ color: 0xb0794f });
const icedGeometry = new THREE.CylinderGeometry(0.104, 0.082, 0.23, 14);
const icedMaterial = new THREE.MeshLambertMaterial({ color: 0xe7eff6, transparent: true, opacity: 0.88 });
const iceGeometry = new THREE.BoxGeometry(0.05, 0.05, 0.05);
const iceMaterial = new THREE.MeshLambertMaterial({ color: 0xf4fbff, transparent: true, opacity: 0.85 });
const strawGeometry = new THREE.CylinderGeometry(0.012, 0.012, 0.32, 8);
const strawMaterial = new THREE.MeshLambertMaterial({ color: 0xf0a3bd });

export function createCup() {
  const group = new THREE.Group();
  group.visible = false;
  group.position.set(HAND.x, HAND.y, HAND.z);
  group.rotation.z = -0.16;

  // 따뜻한 음료: 종이컵 + 컵홀더 + 김
  const hot = new THREE.Group();
  const body = new THREE.Mesh(cupGeometry, cupMaterial);
  const sleeve = new THREE.Mesh(sleeveGeometry, sleeveMaterial);
  sleeve.position.y = -0.012;
  const hotLiquid = new THREE.Mesh(liquidGeometry, new THREE.MeshBasicMaterial({ color: 0x74432a }));
  hotLiquid.position.y = 0.098;
  hotLiquid.renderOrder = 2;
  const steamPositions = new Float32Array(STEAM_COUNT * 3);
  const steamGeometry = new THREE.BufferGeometry();
  steamGeometry.setAttribute('position', new THREE.BufferAttribute(steamPositions, 3));
  const steamMaterial = new THREE.PointsMaterial({
    color: 0xfff6e0, size: 6, sizeAttenuation: false, transparent: true, opacity: 0.3, depthWrite: false,
  });
  const steam = new THREE.Points(steamGeometry, steamMaterial);
  steam.position.y = 0.11;
  hot.add(body, sleeve, hotLiquid, steam);

  // 아이스 음료: 조금 긴 차가운 컵 + 얼음 세 조각 + 빨대
  const cold = new THREE.Group();
  const coldBody = new THREE.Mesh(icedGeometry, icedMaterial);
  const coldLiquid = new THREE.Mesh(liquidGeometry, new THREE.MeshBasicMaterial({ color: 0xc9a273 }));
  coldLiquid.position.y = 0.075;
  coldLiquid.renderOrder = 2;
  const ice = ICE.map(([x, y, z], index) => {
    const cube = new THREE.Mesh(iceGeometry, iceMaterial);
    cube.position.set(x, 0.06 + y, z);
    cube.rotation.set(index * 0.5, index * 0.9, index * 0.3);
    return cube;
  });
  const straw = new THREE.Mesh(strawGeometry, strawMaterial);
  straw.position.set(0.055, 0.1, -0.03);
  straw.rotation.z = -0.28;
  cold.add(coldBody, coldLiquid, ...ice, straw);
  cold.visible = false;

  group.add(hot, cold);
  group.scale.setScalar(SCALE);

  let drink = null; // 지금 든 음료(없으면 null)
  let shown = 0;    // 0(없음)~1(완전히 보임): 내려놓을 때 살짝 줄어들며 사라진다

  function set(id) {
    if (id === drink) return Boolean(id);
    drink = id ?? null;
    const item = drinkById(drink);
    if (item) {
      const coldNow = Boolean(item.cold);
      hot.visible = !coldNow;
      cold.visible = coldNow;
      hotLiquid.material.color.setHex(item.color);
      coldLiquid.material.color.setHex(item.color);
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
    // 따뜻한 음료만 김이 위로 피어오른다(움직임 줄이기를 켜면 잔잔하게)
    if (!hot.visible) return;
    for (let i = 0; i < STEAM_COUNT; i += 1) {
      const rise = reducedMotion ? 0.18 + i * 0.04 : (seconds * 0.45 + i * 0.29) % 1;
      const sway = reducedMotion ? 0 : Math.sin(seconds * 1.7 + i * 1.3) * 0.035;
      steamPositions.set([sway, 0.02 + rise * 0.42, 0.02 * Math.cos(seconds + i)], i * 3);
    }
    steamGeometry.attributes.position.needsUpdate = true;
    steamMaterial.opacity = (reducedMotion ? 0.24 : 0.2 + 0.12 * Math.sin(seconds * 2.2)) * shown;
  }

  return {
    group,
    set,
    get: () => drink,
    // 같은 방에서 받은 번호(1부터, 0은 없음)로 맞춘다
    setCode(code) { return set(drinkAt(code >= 1 ? code - 1 : -1)?.id ?? null); },
    update,
    // 도형·재질은 여러 잔이 함께 쓰는 것(모듈 공용)이라 여기서 지우지 않는다. 이 잔만의 것만 정리한다.
    dispose: () => {
      steamGeometry.dispose();
      steamMaterial.dispose();
      hotLiquid.material.dispose();
      coldLiquid.material.dispose();
    },
  };
}
