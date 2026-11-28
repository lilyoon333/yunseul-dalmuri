// 마을 안의 쉼 흐름: 눌린 곳을 읽고(걷기 · 벤치 · 텐트), 앉거나 들어가서 쉼 준비 → 쉼 → 끝까지 이어 준다.
// 상태 규칙은 interact.js, 계산은 timer.js·breath.js, 3D 동작은 world(scene.js)가 맡고 여기는 이어 주기만 한다.
import { BENCHES, TENTS, tentDoor, cafeFront, wishTreeFront, chimeFront, seatApproach, MEETING_SEATS, WISH_TREE } from '../village-layout.js';
import { ARRIVE, findSpot, spotFromHit, initialState, reduce } from '../interact.js';
import { renderRestSheet } from './rest-sheet.js';
import { renderRestOverlay } from './rest-overlay.js';
import { renderEndPanel } from './end.js';
import { isNearPond } from '../pond-interact.js';

const BEHIND_BENCH = 1.3; // 일어나서 서는 곳: 벤치 뒤쪽(앞은 연못일 수 있어서)

const TREE_REACH = 3; // 소원 나무 중심에서 이 거리 안이면 "나무 앞"
const nearTree = (me) => Math.hypot(me.x - WISH_TREE.x, me.z - WISH_TREE.z) <= TREE_REACH;

const FRONT_OF = { cafe: cafeFront, 'wish-tree': wishTreeFront, chime: chimeFront }; // 시설을 눌렀을 때 걸어가 설 자리

// world: createWorld가 돌려준 것, root: 마을 화면 덩어리, setCloseUp: 쉬는 동안 카메라를 가까이/원래대로
// sound: { box(소리 상자), earphone(이어폰 안내 기억) }
// chat: { say(번호), voice } 모임터 인사말 보내기와 목소리 켜고 끄기(voice는 같이 있는 마을에서만 있다)
export function createRestFlow({ world, root, reduced, setCloseUp, wish, sound, chat }) {
  let state = initialState();
  let layer = null;
  let overlay = null;
  let visiting = null; // 'cafe' | 'wish-tree' | 'chime': 시설 앞으로 가는 중(앉기·쉬기와 별개라 상태 규칙에는 넣지 않는다)

  const dispatch = (event) => { state = reduce(state, event, world.occupiedSpots()); };
  const mode = (value) => { root.dataset.mode = value; }; // CSS가 안내·버튼을 보이고 숨기는 데 쓴다
  mode(state.mode);

  function show(node) {
    layer?.remove();
    layer = node;
    if (node) {
      root.append(node);
      node.querySelector('[data-autofocus]')?.focus({ preventScroll: true });
    }
  }

  function openSheet() {
    mode('seated');
    show(renderRestSheet({ kind: state.spot.kind, onStart: startRest, onLeave: stand, onSay: state.spot.kind === 'circle' ? chat.say : undefined, voice: state.spot.kind === 'circle' ? chat.voice : undefined }));
  }

  function startRest(minutes) {
    dispatch({ type: 'start' });
    mode('resting');
    overlay = renderRestOverlay({ minutes, reduced, sound, onBreath: world.setBreath, onFinish: finishRest, onStop: endRest });
    show(overlay.node);
  }

  function finishRest() {
    sound.box.endBell(); // 시간이 다 돼서 끝났을 때만 종소리(사용자가 소리를 켠 경우)
    endRest();
  }

  function endRest() {
    sound.box.stop();
    overlay = null;
    world.setBreath(null);
    dispatch({ type: 'finish' });
    mode('seated');
    show(renderEndPanel({ onAgain: openSheet, onBack: stand }));
  }

  function stand() {
    const { spot } = state;
    dispatch({ type: 'stand' });
    if (spot.kind === 'tent') {
      world.setTentLit(spot.index, false);
      world.standUp(tentDoor(TENTS[spot.index]));
    } else {
      world.standUp({ x: spot.x - Math.sin(spot.facing) * BEHIND_BENCH, z: spot.z - Math.cos(spot.facing) * BEHIND_BENCH }); // 자리 뒤쪽에 선다(벤치·모임터 공통)
    }
    setCloseUp(false);
    mode('walking');
    show(null);
  }

  function arrive() {
    const { spot } = state;
    dispatch({ type: 'arrive' });
    if (spot.kind === 'tent') {
      world.enterTent(spot, reduced);
      world.setTentLit(spot.index, true);
    } else {
      world.sitAt(spot, reduced);
    }
    setCloseUp(true);
    openSheet();
  }

  // 화면에서 눌린 곳(clientX, clientY)을 읽는다. 앉았거나 쉬는 동안에는 걷기·자리 고르기를 하지 않는다.
  function handleTap(point) {
    if (state.mode === 'seated' || state.mode === 'resting' || wish.isOpen()) return;
    const village = { benches: BENCHES, tents: TENTS, seats: MEETING_SEATS };
    const ground = world.pickGround(point.x, point.y);
    // 시설 모양을 직접 맞혔으면 그 시설. 아니면 눌린 바닥이 시설 가까이인지 본다.
    const hit = world.pickSpot(point.x, point.y);
    visiting = ['cafe', 'wish-tree', 'chime'].includes(hit?.kind) ? hit.kind : null;
    if (visiting) {
      if (visiting === 'chime') sound.box.prime(); // 누른 순간에 소리 장치를 깨워 둔다(도착했을 때 소리가 나게)
      dispatch({ type: 'walk' });
      mode('walking');
      world.walkTo(FRONT_OF[visiting]());
      return;
    }
    if (ground && isNearPond(ground)) world.rippleAt(ground); // 연못을 누르면 물결(걷기는 그대로 이어진다)
    const taken = world.occupiedSpots(); // 다른 사람이 쓰는 자리는 고를 수 없다(R20·R21)
    const found = hit ? spotFromHit(hit, village) : ground && findSpot(ground, village, taken);
    const spot = found && !taken.has(found.id) ? found : null;
    if (spot) {
      dispatch({ type: 'select', spot });
      mode('approaching');
      // 텐트는 문 앞으로 간다(벽을 뚫고 들어가 보이지 않게). 벤치는 가장 가까이 갈 수 있는 곳까지.
      world.walkTo(spot.kind === 'tent' ? tentDoor(TENTS[spot.index]) : spot.kind === 'circle' ? seatApproach(spot) : { x: spot.x, z: spot.z });
    } else if (ground) {
      dispatch({ type: 'walk' });
      mode('walking');
      world.walkTo(ground);
    }
  }

  // 키보드로 걷기 시작해도 되는지 알려 준다. 쉬는 중이면 안 되고, 가던 중이면 가던 길을 그만두고,
  // 앉아 있거나 텐트 안이면 일어나서 걷는다.
  function allowKeyboardMove() {
    if (state.mode === 'resting' || wish.isOpen()) return false;
    visiting = null;
    if (state.mode === 'seated') {
      stand();
    } else if (state.mode === 'approaching') {
      dispatch({ type: 'walk' });
      mode('walking');
      world.cancelWalk();
    }
    return true;
  }

  // 그릴 때마다 부른다: 가던 중이던 자리에 도착했는지 본다.
  function tick() {
    if (visiting && !world.isBusy()) {
      const arrived = visiting;
      visiting = null;
      if (arrived === 'cafe') world.greetBarista(); // 가게 앞에 도착(또는 막혀서 멈춤): 알바생이 인사한다
      else if (arrived === 'chime') {
        world.ringChime();
        sound.box.tap();
      } else if (nearTree(world.getPlayerPosition())) wish.open(); // 나무 앞에 닿았을 때만 소원 시트를 연다
    }
    if (state.mode !== 'approaching' || world.isBusy()) return;
    const me = world.getPlayerPosition();
    const { spot } = state;
    if (Math.hypot(me.x - spot.x, me.z - spot.z) <= ARRIVE[spot.kind]) {
      arrive();
    } else {
      dispatch({ type: 'walk' }); // 막혀서 가까이 못 갔다면 걷는 상태로 돌아간다
      mode('walking');
    }
  }

  // 같은 자리를 동시에 골라 내가 양보해야 할 때: 쉬는 중이면 쉼을 멈추고 일어난다(seat-conflict.js가 정한다).
  function yieldSeat() {
    if (state.mode === 'resting') {
      overlay?.dispose();
      endRest();
    }
    if (state.mode === 'seated') stand();
  }

  return { handleTap, tick, allowKeyboardMove, yieldSeat, getState: () => state, dispose: () => { overlay?.dispose(); layer?.remove(); } };
}
