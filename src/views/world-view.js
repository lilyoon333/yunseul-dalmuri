// VL_0100 마을: 3D 장면을 화면에 붙이고 조작과 그리기 반복을 이어 준다.
// 3D 도구는 무거워서 마을에 들어갈 때 처음 불러온다(입구·동물 고르기는 가볍게 열린다).
import { el } from '../dom.js';
import { createRig, approachRig, easeFactor, closeUp } from '../camera-rig.js';
import { attachWorldInput } from './world-input.js';
import { createRestFlow } from './rest-flow.js';
import { createKeyboard } from './keyboard.js';
import { worldDirection } from '../keyboard-move.js';
import { createHud } from './hud.js';
import { createWishFlow } from './wish-flow.js';
import { createWishesApi } from '../wishes-api.js';
import { createVisitsApi } from '../visits-api.js';
import { readInviteKey } from '../together-flow.js';
import { isAtShore } from '../pond-interact.js';
import { phraseAt, canSay } from '../chat-lines.js';
import { SUPABASE } from '../config.js';
import { startTogether } from './together-wire.js';
import { createSoundBox } from '../sound/sound-box.js';
import { createEarphoneStore } from '../earphone-store.js';

function supportsWebGL() {
  try {
    const probe = document.createElement('canvas');
    return Boolean(probe.getContext('webgl2') || probe.getContext('webgl'));
  } catch {
    return false;
  }
}

function messageView(text, onExit) {
  const back = el('button', { type: 'button', className: 'primary', text: '돌아가기' });
  back.addEventListener('click', onExit);
  return el('section', { className: 'view' }, [
    el('h1', { className: 'brand', tabindex: '-1', 'data-autofocus': '', text: text }),
    el('p', { className: 'lead', text: '지금 쓰는 폰이나 브라우저에서는 3D 마을을 열 수 없어요.' }),
    back,
  ]);
}

export function renderWorldView({ animalId, nickname, onExit }) {
  if (!supportsWebGL()) return messageView('마을을 열 수 없어요', onExit);

  const debug = new URLSearchParams(location.search).has('debug');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = el('canvas', { className: 'world-canvas', role: 'img', 'aria-label': '달밤 마을' });
  const loading = el('p', { className: 'world-loading', text: '마을을 여는 중이에요…' });
  let runToggled = false; // 화면의 뛰기 버튼이 켜져 있는지
  let jumpTapped = false; // 화면의 점프 버튼을 눌렀는지(한 번 쓰고 지운다)
  let greetCount = 0; // 내가 인사한 횟수(다른 사람 화면에서 고개를 숙이게 알려 준다)
  let say = { index: -1, count: 0 }; // 내가 마지막으로 한 인사말(번호)과 횟수
  let lastSaidAt = -Infinity;
  const hud = createHud({
    onExit: leave,
    showStats: debug,
    onRunToggle: (on) => { runToggled = on; },
    onJump: () => { jumpTapped = true; },
    onGreet: greet,
    onLantern: () => world?.floatLantern(),
  });
  const root = el('section', { className: 'world' }, [canvas, loading, hud.node]);

  let alive = true;
  let world = null;
  let flow = null;
  let wish = null;
  const sound = { box: createSoundBox(), earphone: createEarphoneStore() };
  let together = null;
  let detachInput = () => {};
  let keyboard = null;
  let resizeObserver = null;
  let target = createRig();
  let beforeCloseUp = null;
  let current = target;

  // 쉬는 동안에는 내 동물 가까이로, 끝나면 보던 거리로 돌아온다
  function setCloseUp(on) {
    if (on) {
      beforeCloseUp = target;
      target = closeUp(target);
    } else if (beforeCloseUp) {
      target = beforeCloseUp;
      beforeCloseUp = null;
    }
  }

  function leave() {
    if (!alive) return;
    alive = false;
    detachInput();
    keyboard?.dispose();
    resizeObserver?.disconnect();
    flow?.dispose();
    wish?.dispose();
    sound.box.dispose();
    together?.dispose();
    world?.dispose();
    onExit();
  }

  // 모임터 인사말: 1초에 한 번까지. 내 화면에 말풍선을 띄우고 번호만 같은 방에 알린다.
  const chat = {
    say(index) {
      const text = phraseAt(index);
      if (!text || !canSay({ lastAt: lastSaidAt, now: Date.now() })) return;
      lastSaidAt = Date.now();
      world.say(text);
      say = { index, count: say.count + 1 };
    },
  };

  // 인사: 서 있거나 걷는 중에만 한다. 앉거나 쉬는 중에는 하지 않는다.
  function greet() {
    if (world?.greet()) greetCount += 1;
  }

  // 방향키·WASD가 눌려 있으면 화면 기준 방향으로 걷는다. 쉬는 중에는 걷지 않는다.
  function keyboardMove() {
    const axis = keyboard.axis();
    if (axis.forward === 0 && axis.right === 0) return null;
    return flow.allowKeyboardMove() ? worldDirection(axis, current.yaw) : null;
  }

  // 이번 장면에 보낼 조작: 걷는 방향, 뛰는 중인지, 점프할지. 앉아 있거나 쉬는 중에는 점프하지 않는다.
  function readInput() {
    const move = keyboardMove();
    const { mode } = flow.getState();
    const wantsJump = keyboard.takeJump() || jumpTapped;
    jumpTapped = false;
    return { move, running: keyboard.isRunning() || runToggled, jump: wantsJump && (mode === 'walking' || mode === 'approaching') };
  }

  function startLoop() {
    let frames = 0;
    let since = performance.now();
    function frame(now) {
      if (!alive) return;
      current = approachRig(current, target, easeFactor(reduced));
      world.update(now / 1000, reduced, current, readInput());
      flow.tick();
      together?.tick();
      hud.setLanternVisible(isAtShore(world.getPlayerPosition()));
      world.render(current);
      frames += 1;
      if (debug && now - since >= 1000) {
        const { calls, triangles } = world.stats();
        hud.setStats(`${frames}장/초 · 그리기 ${calls}번 · 삼각형 ${triangles}`);
        frames = 0;
        since = now;
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }


  async function start() {
    try {
      const { createWorld } = await import('../world3d/scene.js');
      if (!alive) return;
      world = createWorld(canvas, { animalId, nickname });
      wish = createWishFlow({ world, root, api: createWishesApi(SUPABASE) });
      flow = createRestFlow({ world, root, reduced, setCloseUp, wish, sound, chat });
      together = startTogether({ hud, world, root, getFlow: () => flow, animalId, nickname, getExtra: () => ({ greetCount, say }), chat });
      keyboard = createKeyboard();
      // 확인용(주소에 ?debug일 때만): 시험 페이지가 내 동물 위치와 상태를 읽을 수 있게 한다
      if (debug) {
        window.__calmDebug = {
          position: world.getPlayerPosition, height: world.getPlayerHeight, mode: () => root.dataset.mode,
          pickSpot: world.pickSpot, pickGround: world.pickGround, walkTo: world.walkTo, standUp: world.standUp, // 확인용(?debug일 때만)
        };
      }
      resizeObserver = new ResizeObserver(() => world.resize(root.clientWidth, root.clientHeight));
      resizeObserver.observe(root);
      world.resize(root.clientWidth, root.clientHeight);
      detachInput = attachWorldInput(canvas, {
        getRig: () => target,
        setRig: (rig) => { target = rig; },
        onTap: (point) => flow.handleTap(point),
      });
      // 마을에 들어온 것을 관리자용 기록에 한 번 남긴다(기다리지 않는다. 실패해도 입장은 그대로).
      createVisitsApi(SUPABASE).addVisit({ nickname, animalId, roomKey: readInviteKey(location.search) });
      loading.remove();
      startLoop();
    } catch (error) {
      console.error('마을을 여는 중 오류', error); // 사용자에게는 쉬운 말로, 원인은 콘솔에 남긴다
      loading.textContent = '마을을 열지 못했어요. 돌아가서 다시 해 주세요.';
    }
  }

  start();
  return root;
}
