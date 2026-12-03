// 3D 마을 장면 만들기. 화면 크기, 카메라, 그리기 반복을 맡고, 마을의 각 부분은 같은 폴더의 파일이 만든다.
import * as THREE from '../../vendor/three/three.module.js';
import { cameraPosition, easeFactor } from '../camera-rig.js';
import { VILLAGE } from '../village-layout.js';
import { walkObstacles } from '../village-obstacles.js';
import { createNavigator, BODY_RADIUS } from '../walk.js';
import { addSky } from './sky.js';
import { addGround } from './ground.js';
import { addLights } from './lights.js';
import { addPaths } from './paths.js';
import { addPond } from './pond.js';
import { addTrees } from './trees.js';
import { addFlowers } from './flowers.js';
import { addFence } from './fence.js';
import { addLanterns } from './lanterns.js';
import { addBenches } from './benches.js';
import { addSwing } from './swing.js';
import { addMailbox } from './mailbox.js';
import { addTents } from './tents.js';
import { addChime } from './chime.js';
import { addFireflies } from './fireflies.js';
import { addHitAreas } from './hit-areas.js';
import { addCafe } from './cafe.js';
import { addBarista } from './barista.js';
import { addWishTree } from './wish-tree.js';
import { createOthers } from './others.js';
import { addSkyLanterns } from './sky-lanterns.js';
import { addWishLanterns } from './wish-lanterns.js';
import { addPaperBoats } from './paper-boats.js';
import { addSnow } from './snow.js';
import { addMeeting } from './meeting.js';
import { createPlayer } from './player.js';

const NIGHT = 0x0b1430;
const EYE_HEIGHT = 1; // 카메라가 바라보는 높이(동물 몸통쯤)

export function createWorld(canvas, { animalId, nickname }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); // 폴라로이드로 담으려면 마지막 그림을 남겨 둔다
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); // 폰 부담을 줄이려 2배까지만
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(NIGHT);
  scene.fog = new THREE.FogExp2(NIGHT, 0.011);
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 400);

  const sky = addSky(scene);
  addGround(scene);
  addLights(scene);
  addPaths(scene);
  addTrees(scene);
  addFlowers(scene);
  addFence(scene);
  addLanterns(scene);
  addBenches(scene);
  const swing = addSwing(scene);
  const mailbox = addMailbox(scene);
  const tents = addTents(scene);
  const cafe = addCafe(scene);
  const barista = addBarista(scene);
  const hitAreas = addHitAreas(scene);

  const obstacles = walkObstacles();
  const navigator = createNavigator(obstacles, { walkRadius: VILLAGE.walkRadius, bodyRadius: BODY_RADIUS });
  const player = createPlayer(scene, {
    animalId, nickname, navigator, obstacles, walkRadius: VILLAGE.walkRadius,
    start: VILLAGE.spawn, heading: Math.PI, // 광장 쪽(-z)을 본다
  });
  // 움직임이 있는 것들: 매 장면마다 update로 시간을 알려 준다.
  const wishTree = addWishTree(scene);
  const chime = addChime(scene);
  const pond = addPond(scene);
  const skyLanterns = addSkyLanterns(scene);
  const wishLanterns = addWishLanterns(scene);
  const boats = addPaperBoats(scene);
  const meeting = addMeeting(scene);
  const snow = addSnow(scene); // 눈 오는 밤 분위기(기본은 꺼짐)
  const others = createOthers(scene, { setTentLit: tents.setLit });
  const fireflies = addFireflies(scene);
  const animated = [sky, pond, skyLanterns, wishLanterns, boats, meeting, chime, fireflies, wishTree, swing, mailbox];

  let focus = { ...player.getPosition() }; // 카메라가 바라보는 바닥 지점(내 동물을 서서히 따라간다)
  let lastSeconds = null;
  let clock = 0; // 마지막으로 받은 시간(알바생 인사 시각에 쓴다)
  // 카메라가 나무·텐트 같은 큰 것 속으로 들어가지 않게: 그 앞까지만 물러난다(카메라가 나무 잎에 가리는 일을 줄인다).
  const camBlockers = obstacles.filter((o) => ['tree', 'tent', 'cafe', 'wish-tree'].includes(o.kind));
  let camDistance = null;
  const raycaster = new THREE.Raycaster();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3();
  const pointer = new THREE.Vector2();

  function resize(width, height) {
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
  }

  // rig: 지금 카메라(별똥별이 카메라가 바라보는 쪽 하늘에 나타나게 한다)
  // input: { move: 키보드로 걷는 방향 {x, z}(길이 1)이나 null, running: 뛰는 중인지, jump: 이번에 점프하는지 }
  function update(seconds, reducedMotion, rig, input = {}) {
    const delta = lastSeconds === null ? 0 : Math.min(0.1, seconds - lastSeconds); // 탭이 멈췄다 돌아와도 순간이동하지 않게
    lastSeconds = seconds;
    player.setRunning(Boolean(input.running));
    if (input.jump) player.jump();
    if (input.move) player.driveBy(input.move, delta, reducedMotion);
    player.update(delta, seconds, reducedMotion);
    const me = player.getPosition();
    const ease = easeFactor(reducedMotion);
    focus = { x: focus.x + (me.x - focus.x) * ease, z: focus.z + (me.z - focus.z) * ease };
    animated.forEach((item) => item.update(seconds, reducedMotion, rig, me)); // 반딧불이는 내 자리를 받아 모여든다
    snow.update(seconds, reducedMotion, focus); // 눈은 카메라가 바라보는 바닥 둘레에서 내린다
    cafe.update(seconds, reducedMotion);
    others.update(delta, seconds, reducedMotion);
    barista.update(seconds, reducedMotion, me);
    clock = seconds;
  }

  function render(rig) {
    const target = { x: focus.x, y: EYE_HEIGHT, z: focus.z };
    // 내 동물에서 카메라 쪽으로 가는 선에 나무·텐트가 있으면 그 앞으로 당겨 온다
    const dirX = Math.sin(rig.yaw) * Math.cos(rig.pitch);
    const dirZ = Math.cos(rig.yaw) * Math.cos(rig.pitch);
    let limit = rig.distance;
    for (const block of camBlockers) {
      const pad = block.kind === 'tree' ? block.r * 2.4 + 0.4 : block.r + 0.6;
      const rx = block.x - target.x;
      const rz = block.z - target.z;
      const along = rx * dirX + rz * dirZ;
      if (along <= 0.8 || along - pad > limit) continue;
      const across = Math.abs(rx * dirZ - rz * dirX);
      if (across >= pad) continue;
      const back = Math.sqrt(pad * pad - across * across);
      limit = Math.max(2.6, Math.min(limit, along - back));
    }
    camDistance = camDistance === null ? limit : camDistance + (limit - camDistance) * 0.25;
    const safeRig = { ...rig, distance: Math.min(rig.distance, camDistance) };
    const position = cameraPosition(safeRig, target);
    camera.position.set(position.x, position.y, position.z);
    camera.lookAt(target.x, target.y, target.z);
    renderer.render(scene, camera);
  }

  // 화면을 눌렀을 때 그 아래 바닥 위치(x, z). 하늘을 눌렀다면 null.
  function pickGround(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    return raycaster.ray.intersectPlane(ground, hit) ? { x: hit.x, z: hit.z } : null;
  }

  // 화면을 눌렀을 때 맞은 벤치·텐트({ kind, index }). 아무것도 없으면 null.
  function pickSpot(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const [first] = raycaster.intersectObjects(hitAreas, false);
    return first ? first.object.userData : null;
  }

  function stats() {
    const { calls, triangles } = renderer.info.render;
    return { calls, triangles };
  }

  // 지금 보이는 달밤 마을을 그대로 사진으로 담는다(폴라로이드 합성에 쓴다).
  function capture() {
    renderer.render(scene, camera);
    return renderer.domElement.toDataURL('image/png');
  }

  // 앉고 일어날 때 그네도 함께 알려 준다(앉아 있는 동안 그네가 크게 흔들리지 않게).
  function sitAt(spot, reducedMotion) {
    player.sitAt(spot, reducedMotion);
    swing.setSeated(spot.kind === 'swing');
  }

  function standUp(point) {
    swing.setSeated(false);
    player.standUp(point);
  }

  return {
    resize, update, render, stats, pickGround, pickSpot, capture,
    walkTo: player.walkTo, cancelWalk: player.cancelWalk, sitAt, enterTent: player.enterTent, standUp,
    isBusy: player.isBusy, setBreath: player.setBreath, getPlayerPosition: player.getPosition, getPlayerHeight: player.getHeight,
    setTentLit: tents.setLit,
    setWishCount: wishTree.setWishCount, setPeers: others.setPeers,
    ringChime: chime.ring,
    rippleAt: (point) => pond.ripple(point.x, point.z),
    floatLantern: () => { const me = player.getPosition(); skyLanterns.float(me.x, me.z); },
    greet: player.greet,
    say: player.say,
    sayPeer: (key, text) => others.say(key, text),
    react: player.react,
    reactPeer: (key, emoji) => others.react(key, emoji),
    holdDrink: player.holdDrink,
    sipDrink: player.sip,
    getDrink: player.getDrink,
    setSnow: snow.setEnabled,
    setCozy: meeting.setCozy,
    // 새로 생긴 밤 놀이들
    launchBoat: () => boats.launch(),
    floatWishLantern: (text) => { const me = player.getPosition(); wishLanterns.float(text, me.x, me.z); },
    toggleSparkler: (on) => player.toggleSparkler(on, clock),
    getSparkler: player.getSparkler,
    toggleBouquet: player.holdBouquet,
    getBouquet: player.getBouquet,
    getBoatCount: boats.count,
    getWishLanternCount: wishLanterns.count,
    baristaSay: (text) => barista.say(text),
    occupiedSpots: others.occupied,
    greetBarista: () => barista.greetNow(clock),
    dispose: () => { player.dispose(); others.dispose(); barista.dispose(); snow.dispose(); renderer.dispose(); },
  };
}
