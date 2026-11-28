// 같은 방의 다른 동물들: 받은 상태(위치·모습)를 따라 부드럽게 걷고, 벤치에 앉고, 텐트에 들어가면 사라지고 텐트에 불이 켜진다.
// 걷는 위치는 2초에 한 번쯤만 오기 때문에, 이전 위치에서 새 위치로 걸어가는 모습으로 이어 붙인다.
import { BENCHES, TENTS, MEETING_SEATS } from '../village-layout.js';
import { createAnimal } from './animal3d.js';
import { createNameTag, createBubble } from './nametag.js';
import { createEmojiPops } from './emoji-pop.js';
import { createCup } from './cup3d.js';
import { BUBBLE_SECONDS, phraseAt } from '../chat-lines.js';

const SPEED = 3.2;        // 다른 동물이 걷는 빠르기(내가 뛰는 것보다 느리게, 도착 위치가 늦게 와도 자연스럽게)
const TURN_SPEED = 10;
const STEPS_PER_UNIT = 4.2;
const SEAT_HEIGHT = 0.44;
const BOW_SECONDS = 1.1;

const turnToward = (current, target, amount) => {
  const gap = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + gap * Math.min(1, amount);
};

function spotOf(state) {
  const { spot } = state;
  if (!spot || state.mode === 'walking') return null;
  const list = { tent: TENTS, bench: BENCHES, circle: MEETING_SEATS }[spot.kind];
  return { ...list[spot.index], kind: spot.kind, index: spot.index };
}

export function createOthers(scene, { setTentLit }) {
  const players = new Map(); // 접속 이름표 → { animal, tag, x, z, facing, phase, target, ... }
  let litTents = new Set();

  function add(peer) {
    const animal = createAnimal(peer.animalId);
    if (!animal) return null;
    const tag = peer.nickname ? createNameTag(peer.nickname) : null;
    if (tag) animal.group.add(tag.sprite);
    const bubble = createBubble(2.95);
    bubble.sprite.scale.multiplyScalar(0.75);
    animal.group.add(bubble.sprite);
    const pops = createEmojiPops(animal.group);
    const cup = createCup();
    animal.group.add(cup.group);
    scene.add(animal.group);
    return { animal, tag, bubble, pops, cup, bubbleLeft: 0, x: peer.x, z: peer.z, facing: 0, phase: 0, peer, animalId: peer.animalId, nickname: peer.nickname, greets: peer.greetCount, said: peer.say.count, bowAge: BOW_SECONDS };
  }

  function remove(player) {
    scene.remove(player.animal.group);
    player.tag?.dispose();
    player.bubble.dispose();
    player.pops.dispose();
    player.cup.dispose();
    player.animal.dispose();
  }

  // peers: [{ key, animalId, nickname, x, z, mode, spot }] (나는 빠져 있다)
  function setPeers(peers) {
    const seen = new Set();
    for (const peer of peers) {
      seen.add(peer.key);
      let player = players.get(peer.key);
      // 동물이나 닉네임이 바뀌면 새로 만든다
      if (player && (player.animalId !== peer.animalId || player.nickname !== peer.nickname)) {
        remove(player);
        players.delete(peer.key);
        player = null;
      }
      if (!player) {
        player = add(peer);
        if (!player) continue;
        players.set(peer.key, player);
      }
      if (peer.greetCount > player.greets) player.bowAge = 0; // 인사 횟수가 늘면 고개를 숙인다
      player.greets = peer.greetCount;
      // 말한 횟수가 늘면 그 번호의 인사말을 말풍선으로 띄운다(번호가 목록에 없으면 띄우지 않는다)
      const text = peer.say.count > player.said ? phraseAt(peer.say.index) : null;
      if (text) {
        player.bubble.say(text);
        player.bubbleLeft = BUBBLE_SECONDS;
      }
      player.said = peer.say.count;
      player.cup.set(peer.drink?.id ?? null); // 상대가 든 음료가 바뀌면 손에 든 컵도 바뀐다
      player.peer = peer;
    }
    for (const [key, player] of players) {
      if (!seen.has(key)) {
        remove(player);
        players.delete(key);
      }
    }
    syncTents();
  }

  function syncTents() {
    const next = new Set();
    for (const { peer } of players.values()) {
      const spot = spotOf(peer);
      if (spot?.kind === 'tent') next.add(spot.index);
    }
    TENTS.forEach((_, index) => { if (next.has(index) !== litTents.has(index)) setTentLit(index, next.has(index)); });
    litTents = next;
  }

  function update(delta, seconds, reducedMotion) {
    for (const player of players.values()) {
      const spot = spotOf(player.peer);
      const goal = spot ? { x: spot.x, z: spot.z } : player.peer;
      const dx = goal.x - player.x;
      const dz = goal.z - player.z;
      const distance = Math.hypot(dx, dz);
      const step = Math.min(distance, SPEED * delta);
      const moving = distance > 0.05 && !spot;
      if (distance > 0) {
        player.x += (dx / distance) * step;
        player.z += (dz / distance) * step;
      }
      if (moving) {
        const heading = Math.atan2(dx, dz);
        player.facing = reducedMotion ? heading : turnToward(player.facing, heading, delta * TURN_SPEED);
        player.phase += step * STEPS_PER_UNIT;
      } else if (spot && spot.kind !== 'tent') {
        player.facing = spot.facing;
      }
      const sitting = Boolean(spot) && spot.kind !== 'tent';
      player.animal.group.visible = spot?.kind !== 'tent';
      player.animal.group.position.set(player.x, sitting ? SEAT_HEIGHT : 0, player.z);
      player.animal.group.rotation.y = player.facing;
      if (player.bubbleLeft > 0) {
        player.bubbleLeft -= delta;
        if (player.bubbleLeft <= 0) player.bubble.hide();
      }
      player.bowAge += delta;
      const bow = player.bowAge < BOW_SECONDS && !sitting && !spot ? Math.sin((player.bowAge / BOW_SECONDS) * Math.PI) : 0;
      player.animal.pose({ phase: player.phase, moving, seconds, reducedMotion, sitting, breath: null, airborne: false, running: false, bow });
      player.pops.update(delta, reducedMotion);
      player.cup.update(seconds, reducedMotion);
    }
  }

  return {
    setPeers, update, count: () => players.size,
    // 같은 방 사람이 채팅을 보내면 그 사람 동물 머리 위에 BUBBLE_SECONDS 동안 띄운다.
    say(key, text) {
      const player = players.get(key);
      if (!player || !text) return false;
      player.bubble.say(text);
      player.bubbleLeft = BUBBLE_SECONDS;
      return true;
    },
    // 같은 방 사람이 이모지 리액션을 보내면 그 사람 동물 머리 위로 띄운다.
    react(key, emoji) {
      const player = players.get(key);
      return player ? player.pops.pop(emoji) : false;
    },
    // 다른 사람이 쓰고 있는 벤치·텐트 번호표(앉을 수 없다, spec R20·R21)
    occupied() {
      const ids = new Set();
      for (const { peer } of players.values()) {
        const spot = spotOf(peer);
        if (spot) ids.add(spot.id);
      }
      return ids;
    },
    dispose() {
      players.forEach(remove);
      players.clear();
    },
  };
}
