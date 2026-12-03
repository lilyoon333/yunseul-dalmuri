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
import { createGuestbookFlow } from './guestbook-flow.js';
import { createGuestbookApi } from '../guestbook-api.js';
import { readInviteKey } from '../together-flow.js';
import { isAtShore } from '../pond-interact.js';
import { phraseAt, canSay, cleanChat, canChat, MAX_CHAT_LENGTH } from '../chat-lines.js';
import { canReact, isReaction } from '../reactions.js';
import { SUPABASE } from '../config.js';
import { startTogether } from './together-wire.js';
import { createChatBox } from './chat-box.js';
import { createSoundBox } from '../sound/sound-box.js';
import { createAsmr } from '../sound/asmr.js';
import { createEarphoneStore } from '../earphone-store.js';
import { createCozyFlow } from './cozy-flow.js';
import { createJoinToast } from './join-toast.js';
import { cleanNickname } from '../nickname.js';
import { findAnimal } from '../animals.js';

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
  let lastChatAt = -Infinity; // 마지막으로 채팅을 보낸 때(연타 방지)
  let lastReactAt = -Infinity; // 마지막으로 이모지를 보낸 때(연타 방지)
  let chatCount = 0; // 내가 보낸 채팅 수(내 메시지에 붙이는 이름표)
  // 밤 ASMR(실제 모닥불 녹음): 버튼을 누를 때만 소리가 난다.
  // 재생이 막히면(자동재생 차단·음원 실패) 버튼 표시도 꺼진 상태로 되돌린다.
  const asmr = createAsmr({ onStateChange: (on) => hud.setAsmr(on) });
  const hud = createHud({
    onExit: leave,
    showStats: debug,
    onRunToggle: (on) => { runToggled = on; },
    onJump: () => { jumpTapped = true; },
    onGreet: greet,
    onLantern: () => world?.floatLantern(),
    onReact: react,
    onSip: () => world?.sipDrink(),
    onGuestbook: () => guestbook?.open(),
    onSnowToggle: (on) => world?.setSnow(on),
    onCozy: () => cozy?.open(),
    onAsmr: toggleAsmr,
  });
  const root = el('section', { className: 'world' }, [canvas, loading, hud.node]);
  const joinToast = createJoinToast(root); // 같은 방에 새로 들어온 사람 알림

  // 시트(소원 나무·카페·방명록)가 열려 있는 동안에는 왼쪽 아래 채팅창·리액션 바를 숨긴다(시트와 겹치지 않게).
  // :has()를 지원하지 않는 브라우저도 있으니 data-sheet="open"을 함께 토글한다.
  const sheetWatcher = new MutationObserver(() => {
    if (root.querySelector('.sheet')) root.dataset.sheet = 'open';
    else delete root.dataset.sheet;
  });
  sheetWatcher.observe(root, { childList: true, subtree: true });

  let alive = true;
  let world = null;
  let flow = null;
  let wish = null;
  let guestbook = null;
  let chatBox = null;
  let cozy = null;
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
    sheetWatcher.disconnect();
    detachInput();
    keyboard?.dispose();
    resizeObserver?.disconnect();
    flow?.dispose();
    wish?.dispose();
    guestbook?.dispose();
    cozy?.dispose();
    asmr.dispose();
    joinToast.dispose();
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

  // 밤 ASMR 켜고 끄기: HUD 버튼과 확인용(?debug)이 함께 쓴다. 실제로 켜졌는지 돌려준다.
  function toggleAsmr(on) {
    const next = asmr.toggle(on);
    hud.setAsmr(next);
    return next;
  }

  // 이모지 리액션: 내 동물 머리 위에 먼저 띄우고, 같이 있는 마을이면 같은 방에도 알린다(0.45초에 한 번).
  // 혼자 마을에서도 내 화면에는 그대로 보인다.
  function react(emoji) {
    if (!isReaction(emoji) || !canReact({ lastAt: lastReactAt, now: Date.now() })) return false;
    lastReactAt = Date.now();
    world?.react(emoji);
    together?.sendReaction(emoji);
    return true;
  }

  // 자유 채팅 한 마디: 내 화면 채팅창과 내 동물 말풍선에 먼저 띄우고, 같이 있는 마을이면 같은 방에도 보낸다.
  // 혼자 마을(초대 키 없음)에서도 내 화면에는 그대로 보인다. 0.5초에 한 번까지.
  function sendChat(text) {
    const clean = cleanChat(text);
    if (!clean) return false;
    if (!canChat({ lastAt: lastChatAt, now: Date.now() })) return false;
    lastChatAt = Date.now();
    chatCount += 1;
    world.say(clean);
    chatBox?.addMessage({ id: `me-${chatCount}`, nickname, text: clean, mine: true });
    together?.sendChat(clean);
    return true;
  }

  // 같은 방 사람이 보낸 채팅: 그 사람 동물 머리 위에 말풍선을 띄우고 채팅창에 한 줄 더한다.
  function receiveChat({ id, senderKey, nickname: who, text }) {
    chatBox?.addMessage({ id, nickname: who, text });
    world.sayPeer(senderKey, text);
  }

  // 같은 방 사람이 보낸 이모지: 그 사람 동물 머리 위에 띄운다.
  function receiveReaction({ senderKey, emoji }) {
    world?.reactPeer(senderKey, emoji);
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
      hud.setDrinkVisible(Boolean(world.getDrink()));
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
      // 마을 아래 작은 채팅창: 혼자 마을에서도 내 말은 내 화면에 보인다.
      chatBox = createChatBox({ maxLength: MAX_CHAT_LENGTH, onSend: sendChat });
      chatBox.setNote(readInviteKey(location.search) ? '같이 있는 사람에게 바로 보여요' : '혼자 마을');
      // 왼쪽 아래 기둥: 이모지 리액션 바가 채팅창 바로 위에 앉는다(오른쪽 버튼과 겹치지 않는다)
      root.append(el('div', { className: 'world-dock' }, [hud.reactionBar, chatBox.node]));
      wish = createWishFlow({ world, root, api: createWishesApi(SUPABASE) });
      // 달밤 놀이(풍등·종이배·스파클라·폴라로이드·우체통·그네): 시트와 토스트를 이어 준다.
      cozy = createCozyFlow({ world, root, onSitSwing: () => flow?.sitSwing() });
      // 오늘의 방명록: 같은 방(?k=) 사람들끼리 한 줄 메모를 나눈다. 키가 없으면 혼자 마을의 방명록.
      guestbook = createGuestbookFlow({
        root, api: createGuestbookApi(SUPABASE), nickname, animalId, roomKey: readInviteKey(location.search),
      });
      flow = createRestFlow({ world, root, reduced, setCloseUp, wish, sound, chat, onMailbox: () => cozy.comfort() });
      together = startTogether({
        hud, world, root, getFlow: () => flow, animalId, nickname, getExtra: () => ({ greetCount, say }), chat,
        onChat: receiveChat,
        onReaction: receiveReaction,
        onJoin: ({ nickname: who, animalId: kind }) => {
          const name = cleanNickname(who) || findAnimal(kind)?.name || '누군가';
          joinToast.announce(`🌙 ${name}님이 마을에 들어왔어요`);
        },
      });
      keyboard = createKeyboard();
      // 확인용(주소에 ?debug일 때만): 시험 페이지가 내 동물 위치와 상태를 읽을 수 있게 한다
      if (debug) {
        window.__calmDebug = {
          position: world.getPlayerPosition, height: world.getPlayerHeight, mode: () => root.dataset.mode,
          pickSpot: world.pickSpot, pickGround: world.pickGround, walkTo: world.walkTo, standUp: world.standUp, // 확인용(?debug일 때만)
          react, holdDrink: (id) => world.holdDrink(id), sipDrink: world.sipDrink, getDrink: world.getDrink,
          visitCafe: flow.visitCafe, sitCircle: flow.sitCircle, isStaring: flow.isStaring,
          // 새로 생긴 밤 놀이 확인용
          cozy: () => cozy, openCozy: () => cozy.open(), closeCozy: () => cozy.close(), isCozyOpen: () => cozy.isOpen(),
          floatWish: (text) => cozy.floatLantern(text), comfort: () => cozy.comfort(), savePolaroid: () => cozy.savePolaroid(),
          launchBoat: () => world.launchBoat(), boatCount: () => world.getBoatCount(), wishLanternCount: () => world.getWishLanternCount(),
          toggleSparkler: (on) => world.toggleSparkler(on), sparklerOn: () => world.getSparkler(),
          toggleBouquet: (on) => world.toggleBouquet(on), bouquetOn: () => world.getBouquet(),
          toggleAsmr: (on) => toggleAsmr(on), asmrOn: () => asmr.isOn(),
          announceJoin: (name) => joinToast.announce(`🌙 ${name}님이 마을에 들어왔어요`),
          sitSwing: () => flow.sitSwing(),
        };
      }
      resizeObserver = new ResizeObserver(() => world.resize(root.clientWidth, root.clientHeight));
      resizeObserver.observe(root);
      world.resize(root.clientWidth, root.clientHeight);
      detachInput = attachWorldInput(canvas, {
        getRig: () => target,
        setRig: (rig) => { target = rig; },
        onTap: (point) => {
          if (cozy?.isOpen()) return; // 놀이 시트가 열려 있는 동안에는 걷지 않는다
          flow.handleTap(point);
        },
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
