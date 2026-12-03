// 내 동물: 눌린 곳으로 걸어가고, 가는 방향을 바라보고, 벤치에 앉고, 텐트에 들어갔다 나온다.
import * as THREE from '../../vendor/three/three.module.js';
import { stepAlong, moveSpeed, BODY_RADIUS } from '../walk.js';
import { moveWithCollision } from '../slide.js';
import { grounded, isAirborne, startJump, stepJump } from '../jump.js';
import { createAnimal } from './animal3d.js';
import { createNameTag, createBubble } from './nametag.js';
import { createEmojiPops } from './emoji-pop.js';
import { createCup } from './cup3d.js';
import { createSparkler } from './sparkler.js';
import { createBouquet } from './bouquet.js';
import { BUBBLE_SECONDS } from '../chat-lines.js';

const TURN_SPEED = 10;   // 방향을 돌리는 빠르기(클수록 빨리)
const STEPS_PER_UNIT = 4.2;
const MARKER_SECONDS = 0.9;
const SEAT_HEIGHT = 0.44; // 벤치 판 위에 몸이 얹히는 높이
const SWING_SEAT_HEIGHT = 0.57; // 그네 의자 위에 몸이 얹히는 높이
const SETTLE_SECONDS = 0.55; // 앉거나 텐트에 들어갈 때 걸리는 시간
const BOW_SECONDS = 1.1;     // 인사로 고개를 숙였다 드는 시간
const SIP_SECONDS = 1.1;     // 한 모금 마시는 시간(컵을 입 쪽으로 올렸다 내린다)
const DOOR_THRESHOLD = 1.5;  // 텐트 중심에서 문턱까지의 거리(텐트 깊이의 절반보다 조금 바깥)

// 두 각도 사이를 가까운 쪽으로 돌린다(예: 350도 → 10도는 20도만 돈다)
function turnToward(current, target, amount) {
  const gap = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + gap * Math.min(1, amount);
}

// 마시기 동작: 앞 35%에서 컵을 올리고, 가운데 동안 입에 대고, 뒤 25%에서 내린다.
function sipLift(t) {
  if (t < 0.35) {
    const k = t / 0.35;
    return k * k * (3 - 2 * k);
  }
  if (t < 0.75) return 1;
  const k = (t - 0.75) / 0.25;
  return 1 - k * k * (3 - 2 * k);
}

// 마시는 동안 고개를 두 번 살짝 까딱인다(컵이 입에 닿은 동안만).
function sipNod(t) {
  if (t < 0.35 || t > 0.8) return 0;
  return Math.sin(((t - 0.35) / 0.45) * Math.PI * 2) * 0.05;
}

function createMarker() {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.4, 28).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xf3d58f, transparent: true, opacity: 0, depthWrite: false }),
  );
  ring.position.y = 0.07;
  return ring;
}

export function createPlayer(scene, { animalId, nickname, navigator, start, heading, obstacles, walkRadius }) {
  const animal = createAnimal(animalId);
  if (!animal) throw new Error(`알 수 없는 동물이에요: ${String(animalId)}`);
  const marker = createMarker();
  scene.add(animal.group, marker);
  // 닉네임 이름표는 동물 그룹에 붙어서 같이 움직이고, 텐트에 들어가 동물이 안 보일 때는 같이 사라진다.
  const tag = nickname ? createNameTag(nickname) : null;
  if (tag) animal.group.add(tag.sprite);
  const bubble = createBubble(2.95); // 모임터 인사말(spec R31)
  bubble.sprite.scale.multiplyScalar(0.75);
  animal.group.add(bubble.sprite);
  const pops = createEmojiPops(animal.group); // 이모지 리액션: 머리 위로 떠올랐다 사라진다
  const cup = createCup(); // 카페에서 받은 따뜻한 음료
  animal.group.add(cup.group);
  // 컵을 들고 있는 기본 자리(마실 때는 여기서 입 쪽으로 올린다)
  const cupHome = cup.group.position.clone();
  const cupHomeTilt = cup.group.rotation.z;
  const sparkler = createSparkler(); // 손에 쥐는 작은 스파클라
  animal.group.add(sparkler.group);
  const bouquet = createBouquet(); // 손에 쥐는 꽃다발
  animal.group.add(bouquet.group);
  let bubbleLeft = 0;

  let position = { x: start.x, z: start.z };
  let height = 0;
  let facing = heading;
  let waypoints = [];
  let phase = 0;
  let markerLeft = 0;
  let sitting = false;
  let breath = null;
  let driven = false; // 이번 장면에 키보드로 걸었는지(걷는 동작을 보여 주려고)
  let running = false; // 뛰는 중(걷는 속도 대신 뛰는 속도로 간다)
  let air = grounded(); // 점프로 떠 있는 높이와 속도
  let tween = null; // 앉기·텐트 들어가기·일어나기 같은 짧은 이동
  let bowAge = BOW_SECONDS; // 인사한 뒤 지난 시간(BOW_SECONDS 이상이면 인사 끝)
  let sipAge = SIP_SECONDS; // 한 모금 마신 뒤 지난 시간(SIP_SECONDS 이상이면 마시기 끝)

  function place() {
    animal.group.position.set(position.x, height + air.height, position.z);
    animal.group.rotation.y = facing;
  }
  place();

  function walkTo(point) {
    if (sitting || tween) return false;
    const plan = navigator.plan(position, point);
    waypoints = plan.waypoints;
    marker.position.set(plan.goal.x, 0.07, plan.goal.z);
    markerLeft = waypoints.length ? MARKER_SECONDS : 0;
    return waypoints.length > 0;
  }

  // 눌러서 가던 길을 그만둔다(키보드로 걷기 시작할 때)
  function cancelWalk() {
    waypoints = [];
    markerLeft = 0;
  }

  // 키보드로 걷기: direction(길이 1인 방향)으로 이번 장면만큼 간다. 장애물에는 부딪혀 미끄러진다.
  function driveBy(direction, deltaSeconds, reducedMotion) {
    if (sitting || tween) return false;
    cancelWalk();
    const distance = moveSpeed(running) * deltaSeconds;
    const next = moveWithCollision(
      position, { x: direction.x * distance, z: direction.z * distance }, obstacles, { walkRadius, bodyRadius: BODY_RADIUS },
    );
    const walked = Math.hypot(next.x - position.x, next.z - position.z);
    position = next;
    phase += walked * STEPS_PER_UNIT;
    driven = walked > 0;
    const heading = Math.atan2(direction.x, direction.z);
    facing = reducedMotion ? heading : turnToward(facing, heading, deltaSeconds * TURN_SPEED);
    return true;
  }

  function settleAt(target, seconds, onDone) {
    waypoints = [];
    markerLeft = 0;
    tween = { from: { x: position.x, y: height, z: position.z }, to: target, t: 0, seconds, onDone };
  }

  // 벤치·그네에 앉는다: spot은 벤치(x, z, facing). 바라보는 쪽을 보고 앉는다.
  function sitAt(spot, reducedMotion) {
    facing = spot.facing;
    sitting = true;
    const height = spot.kind === 'swing' ? SWING_SEAT_HEIGHT : SEAT_HEIGHT;
    settleAt({ x: spot.x, y: height, z: spot.z }, reducedMotion ? 0 : SETTLE_SECONDS);
  }

  // 텐트에 들어간다: 문(광장 쪽) 앞으로 가서 문턱을 넘어 안으로 걸어 들어간 뒤 보이지 않게 된다(텐트 안은 안 보인다).
  function enterTent(spot, reducedMotion) {
    const inward = spot.facing + Math.PI; // 문은 광장을 보고 있으니 안으로 들어가는 방향은 그 반대
    const threshold = { x: spot.x + Math.sin(spot.facing) * DOOR_THRESHOLD, y: 0, z: spot.z + Math.cos(spot.facing) * DOOR_THRESHOLD };
    facing = inward;
    sitting = true;
    const seconds = reducedMotion ? 0 : SETTLE_SECONDS;
    settleAt(threshold, seconds * 0.7, () => {
      settleAt({ x: spot.x, y: 0, z: spot.z }, seconds, () => { animal.group.visible = false; });
    });
  }

  // 일어나거나 텐트에서 나온다: point(바닥 위 x, z)에 선다.
  function standUp(point) {
    tween = null;
    sitting = false;
    animal.group.visible = true;
    position = { x: point.x, z: point.z };
    height = 0;
  }

  function advanceTween(deltaSeconds) {
    tween.t += deltaSeconds;
    const k = tween.seconds <= 0 ? 1 : Math.min(1, tween.t / tween.seconds);
    const eased = k * k * (3 - 2 * k);
    position = { x: tween.from.x + (tween.to.x - tween.from.x) * eased, z: tween.from.z + (tween.to.z - tween.from.z) * eased };
    height = tween.from.y + (tween.to.y - tween.from.y) * eased;
    if (k >= 1) {
      const done = tween.onDone;
      tween = null;
      done?.();
    }
  }

  function walkStep(deltaSeconds, reducedMotion) {
    const step = stepAlong(position, waypoints, moveSpeed(running) * deltaSeconds, facing);
    const walked = Math.hypot(step.position.x - position.x, step.position.z - position.z);
    position = step.position;
    waypoints = step.waypoints;
    phase += walked * STEPS_PER_UNIT;
    facing = reducedMotion ? step.heading : turnToward(facing, step.heading, deltaSeconds * TURN_SPEED);
  }

  // 점프: 앉아 있거나 텐트에 들어가는 중이 아닐 때 땅에서만 뛸 수 있다(공중에서 또 뛰지는 못한다).
  function jump() {
    if (sitting || tween) return false;
    const next = startJump(air);
    if (next === air) return false;
    air = next;
    return true;
  }

  // 인사: 서 있거나 걷는 중에만 고개를 숙인다.
  function greet() {
    if (sitting || tween) return false;
    bowAge = 0;
    return true;
  }

  // 인사말 말풍선: BUBBLE_SECONDS 동안 머리 위에 보인다
  function say(text) {
    bubble.say(text);
    bubbleLeft = BUBBLE_SECONDS;
  }

  // 이모지 리액션: 머리 위로 떠오른다(혼자 마을에서도 내 화면엔 그대로 보인다)
  function react(emoji) {
    return pops.pop(emoji);
  }

  // 따뜻한 음료를 손에 든다(id가 null이면 내려놓는다)
  function holdDrink(id) {
    return cup.set(id ?? null);
  }

  // 한 모금 마신다: 고개를 숙이는 대신 컵을 입 쪽으로 올려 살짝 기대며 마시고, 끝나면 컵을 내려놓는다.
  function sip() {
    if (!cup.get() || sitting || tween || sipAge < SIP_SECONDS) return false;
    sipAge = 0;
    pops.pop('😋'); // 머리 위에 귀엽게 한 번
    return true;
  }

  function update(deltaSeconds, seconds, reducedMotion) {
    bowAge += deltaSeconds;
    if (sipAge < SIP_SECONDS) sipAge = Math.min(SIP_SECONDS, sipAge + deltaSeconds);
    if (bubbleLeft > 0) {
      bubbleLeft -= deltaSeconds;
      if (bubbleLeft <= 0) bubble.hide();
    }
    if (tween) advanceTween(deltaSeconds);
    else if (waypoints.length) walkStep(deltaSeconds, reducedMotion);
    if (sitting || tween) air = grounded();
    else air = stepJump(air, deltaSeconds);
    const moving = waypoints.length > 0 || driven;
    // 마시기: 컵을 입 쪽으로 올렸다가 내리는 정도(0~1). 움직임 줄이기에서는 올린 자세로 가만히 둔다.
    const sipT = Math.min(1, sipAge / SIP_SECONDS);
    const lift = sipAge >= SIP_SECONDS ? 0 : reducedMotion ? 1 : sipLift(sipT);
    const nod = reducedMotion ? 0 : sipNod(sipT);
    cup.group.position.set(cupHome.x - 0.26 * lift, cupHome.y + 0.24 * lift, cupHome.z + 0.06 * lift);
    cup.group.rotation.x = -0.7 * lift;
    cup.group.rotation.z = cupHomeTilt + 0.22 * lift;
    // 마시는 끝자락에 컵을 내려놓는다(손에서 사라지는 동안 제자리로 돌아와 있다)
    if (sipAge < SIP_SECONDS && sipT > 0.9 && cup.get()) cup.set(null);
    animal.pose({
      phase, moving, seconds, reducedMotion, sitting, breath, airborne: isAirborne(air), running,
      bow: bowAge < BOW_SECONDS ? Math.sin((bowAge / BOW_SECONDS) * Math.PI) : 0, sip: lift, nod,
    });
    driven = false;
    place();
    pops.update(deltaSeconds, reducedMotion);
    cup.update(seconds, reducedMotion);
    sparkler.update(deltaSeconds, seconds, reducedMotion);
    bouquet.update(seconds, reducedMotion);

    // 도착 표시: 걷는 동안은 또렷하게, 도착하면 서서히 사라진다
    markerLeft = waypoints.length ? MARKER_SECONDS : Math.max(0, markerLeft - deltaSeconds);
    marker.scale.setScalar(reducedMotion ? 1 : 1 + 0.15 * Math.sin(seconds * 6));
    marker.material.opacity = waypoints.length ? 0.85 : 0.85 * (markerLeft / MARKER_SECONDS);
  }

  return {
    update, walkTo, driveBy, cancelWalk, jump, greet, say, react, holdDrink, sip, sitAt, enterTent, standUp,
    setRunning: (value) => { running = Boolean(value); },
    isBusy: () => waypoints.length > 0 || tween !== null,
    setBreath: (value) => { breath = value; },
    getPosition: () => position,
    getHeight: () => height + air.height,
    getDrink: () => cup.get(),
    // 스파클라를 켜고 끈다(on을 안 주면 반대로 바꾼다). 다 타면 저절로 꺼진다.
    toggleSparkler(on, seconds) {
      const next = on === undefined ? !sparkler.isLit() : Boolean(on);
      if (next) sparkler.ignite(seconds);
      else sparkler.extinguish();
      return sparkler.isLit();
    },
    getSparkler: sparkler.isLit,
    // 꽃다발을 들고 걷는다(on을 안 주면 반대로). 지친 하루에 작은 선물처럼.
    holdBouquet(on) {
      const next = on === undefined ? !bouquet.get() : Boolean(on);
      bouquet.set(next);
      return bouquet.get();
    },
    getBouquet: bouquet.get,
    dispose: () => { tag?.dispose(); bubble.dispose(); pops.dispose(); cup.dispose(); sparkler.dispose(); animal.dispose(); },
  };
}
