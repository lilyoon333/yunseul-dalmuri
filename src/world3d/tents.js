// 텐트 4개: 색이 다른 세모 지붕 천막. 문이 광장을 바라본다. 누가 안에 있으면 문이 따뜻하게 밝아진다(사용 중 표시).
import * as THREE from '../../vendor/three/three.module.js';
import { TENTS } from '../village-layout.js';
import { lowpoly, makeInstanced, placeAround } from './instancing.js';

const COLORS = [0x4fb0a5, 0xf08a7c, 0xf0c05a, 0xa99ae0];
const DOOR_DARK = 0x1c2640;
const DOOR_LIT = 0xffd98a;
const WIDTH = 2.6;
const HEIGHT = 1.9;
const DEPTH = 2.8;
const tint = new THREE.Color();

function triangle(width, height) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(0, height);
  shape.closePath();
  return shape;
}

export function addTents(scene) {
  const body = new THREE.ExtrudeGeometry(triangle(WIDTH, HEIGHT), { depth: DEPTH, bevelEnabled: false });
  body.translate(0, 0, -DEPTH / 2);
  const door = new THREE.ShapeGeometry(triangle(1.2, 1.3));

  const bodies = TENTS.map((tent, i) => ({ ...placeAround(tent, { x: 0, y: 0.02, z: 0 }), color: COLORS[i % COLORS.length] }));
  const doors = TENTS.map((tent) => ({ ...placeAround(tent, { x: 0, y: 0.03, z: DEPTH / 2 + 0.02 }), color: DOOR_DARK }));
  const floors = TENTS.map((tent) => placeAround(tent, { x: 0, y: 0.03, z: 0 }));
  const doorMesh = makeInstanced(door, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), doors);

  scene.add(
    makeInstanced(body, lowpoly(), bodies),
    doorMesh,
    makeInstanced(new THREE.BoxGeometry(WIDTH + 0.5, 0.04, DEPTH + 0.5), lowpoly(0x5d6f58), floors),
  );

  return {
    setLit(index, lit) {
      doorMesh.setColorAt(index, tint.set(lit ? DOOR_LIT : DOOR_DARK));
      doorMesh.instanceColor.needsUpdate = true;
    },
  };
}
