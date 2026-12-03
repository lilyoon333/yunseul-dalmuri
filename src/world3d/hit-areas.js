// 벤치·텐트의 눈에 안 보이는 "누름 영역". 지붕이나 등받이처럼 땅보다 높은 곳을 눌러도 그 시설이 맞혀진다.
import * as THREE from '../../vendor/three/three.module.js';
import { BENCHES, TENTS, MEETING_SEATS, CAFE, CAFE_SCALE, WISH_TREE, CHIME, SWING, MAILBOX } from '../village-layout.js';

const BENCH_AREA = { radius: 1.3, height: 1.4 };
const TENT_AREA = { radius: 2.3, height: 2.3 };
const WISH_TREE_AREA = { radius: 1.8, height: 5.4 }; // 가지 끝 종이까지 누를 수 있게
const SEAT_AREA = { radius: 0.9, height: 1.3 };
const CHIME_AREA = { radius: 1.3, height: 3.2 }; // 기둥과 매달린 풍경 모두 누를 수 있게
const SWING_AREA = { radius: 1.6, height: 3.2 };
const MAILBOX_AREA = { radius: 0.95, height: 1.7 };
const CAFE_AREA = { radius: 2.4 * CAFE_SCALE, height: 3.2 * CAFE_SCALE }; // 알바생과 간판까지 누를 수 있게 높게

export function addHitAreas(scene) {
  const hidden = new THREE.MeshBasicMaterial({ visible: false }); // 그려지지는 않지만 눌림은 받는다
  const areas = [];
  const add = (kind, item, index, { radius, height }) => {
    const area = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 14), hidden);
    area.position.set(item.x, height / 2, item.z);
    area.userData = { kind, index };
    scene.add(area);
    areas.push(area);
  };
  BENCHES.forEach((bench, index) => add('bench', bench, index, BENCH_AREA));
  TENTS.forEach((tent, index) => add('tent', tent, index, TENT_AREA));
  MEETING_SEATS.forEach((seat, index) => add('circle', seat, index, SEAT_AREA));
  add('cafe', CAFE, 0, CAFE_AREA);
  add('swing', SWING, 0, SWING_AREA);
  add('mailbox', MAILBOX, 0, MAILBOX_AREA);
  add('wish-tree', WISH_TREE, 0, WISH_TREE_AREA);
  add('chime', { x: CHIME.x + 0.6, z: CHIME.z }, 0, CHIME_AREA);
  return areas;
}
