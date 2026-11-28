// 달무리(같이 있는 마을) 흐름: 초대 키가 있을 때만, 자리 있는 방에 들어가고 내 상태를 보내고 다른 사람 상태를 받는다.
// 키가 없으면 혼자 마을(윤슬)이고, 연결이 끊겨도 혼자 마을은 계속 쓸 수 있다. 서버 연결은 realtime.js가 맡는다.
import { ROOM_CAPACITY, MAX_ROOMS, roomTopic } from './rooms.js';
import { buildState, readState, shouldSend } from './sync-state.js';
import { cleanChat, readChat } from './chat-lines.js';
import { isReaction, readReaction } from './reactions.js';
import { cleanNickname } from './nickname.js';

const KEY_PATTERN = /^[A-Za-z0-9_-]{6,32}$/;

// 주소의 ?k=… 에서 초대 키를 읽는다. 모양이 맞지 않으면 null(혼자 마을).
export function readInviteKey(search) {
  const key = new URLSearchParams(search).get('k');
  return key && KEY_PATTERN.test(key) ? key : null;
}

// 키(?k=)가 주소에 있는데 모양이 맞지 않으면(링크가 잘렸거나 바뀜) true. 이때는 혼자 마을로 들어가고 새 링크 안내를 보여 준다(spec AC15).
// 키가 아예 없으면 처음부터 혼자 마을이라 안내하지 않는다. 모양만 맞으면 어떤 키든 자기 방이 생기므로, 옛 키는 알아볼 수 없다.
export const BROKEN_LINK_NOTICE = '같이 쉬려면 새 링크를 받아 주세요';
export const hasBrokenInviteKey = (search) => new URLSearchParams(search).has('k') && readInviteKey(search) === null;

// getMine(): { animalId, nickname, x, z, mode, spot } 내 지금 상태. onPeers(list): 읽은 다른 사람 목록. onStatus(text): 화면에 보일 안내.
// onSignal(신호): 같은 방 사람이 보낸 목소리 연결 신호(spec R32)
// onChat({ id, senderKey, nickname, text }): 같은 방 사람이 보낸 채팅(서버에 남지 않는 일회성 메시지).
// onReaction({ senderKey, emoji }): 같은 방 사람이 보낸 이모지 리액션(허용 목록 밖은 버린다).
export function createTogetherFlow({ realtime, key, getMine, onPeers, onStatus, onSignal = () => {}, onChat = () => {}, onReaction = () => {}, selfKey, now = Date.now }) {
  const myNickname = () => cleanNickname(getMine().nickname);
  let room = null;
  let lastSent = null;
  let lastAt = -Infinity;
  let alive = true;

  const sameState = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  function send() {
    const state = buildState(getMine());
    if (room && !sameState(state, lastSent)) {
      room.track(state);
      lastSent = state;
      lastAt = now();
    }
  }

  const readPeers = (list) => list.map(({ key: id, state }) => ({ key: id, ...readState(state) })).filter((peer) => peer.animalId);

  // 방 하나에 들어가 보고, 처음 받은 사람 수로 자리가 있는지 정한다. 자리가 있으면 true.
  function tryRoom(number) {
    return new Promise((resolve) => {
      let decided = false;
      const joining = realtime.joinRoom({
        topic: roomTopic(key, number),
        selfKey,
        onBroadcast: (event, payload) => {
          if (room !== joining) return;
          if (event === 'voice') onSignal(payload);
          if (event === 'chat') {
            const message = readChat(payload, selfKey); // 내가 보낸 것·빈 글·이상한 모양은 버린다
            if (message) onChat(message);
          }
          if (event === 'reaction') {
            const reaction = readReaction(payload, selfKey); // 허용 목록 밖 이모지·내가 보낸 것은 버린다
            if (reaction) onReaction(reaction);
          }
        },
        onStatus: (status) => {
          // 서버는 내가 상태를 한 번 보내야 방 사람 목록을 알려 준다. 동물 정보가 없는 확인용 신호라 다른 사람 화면에는 보이지 않는다.
          if (status === 'joined') joining.track({ probe: 1 });
          if (status === 'closed' && !decided) { decided = true; resolve(false); }
          if (status === 'closed' && decided && room === joining) onStatus('연결이 끊겨서 혼자 걷고 있어요');
        },
        onPeers: (list) => {
          if (!decided) {
            decided = true;
            if (list.length >= ROOM_CAPACITY) {
              joining.leave();
              resolve(false);
              return;
            }
            room = joining;
            resolve(true);
          }
          if (room !== joining) return;
          const peers = readPeers(list);
          onPeers(peers);
          onStatus(`같이 있는 사람 ${peers.length}명`);
        },
      });
    });
  }

  async function join() {
    for (let number = 1; number <= MAX_ROOMS && alive; number += 1) {
      if (await tryRoom(number)) {
        send(); // 들어가자마자 내 동물이 보이게 한 번 보낸다
        return;
      }
    }
    if (alive) onStatus('지금은 마을이 모두 가득 찼어요. 잠시 뒤에 와 주세요.');
  }
  join();

  return {
    // 목소리 연결 신호를 같은 방에 보낸다(들어간 방이 없으면 보내지 않는다)
    signal: (message) => room?.sendBroadcast('voice', message),
    // 자유 채팅을 같은 방에 보낸다. 방에 들어가기 전이거나 빈 글이면 보내지 않고 null.
    // 내 화면의 채팅창·말풍선은 부른 쪽(world-view)이 먼저 띄우므로, 여기서는 남에게만 보낸다.
    sendChat(text) {
      const clean = cleanChat(text);
      if (!room || !clean) return null;
      // id: 보낸 사람 앞 8자 + 보낸 시각. 같은 사람이 연달아 보내도 500ms 제한 때문에 겹치지 않고,
      // 받는 쪽이 이것으로 중복 표시를 막는다(서버가 다시 보내 줘도 한 번만).
      room.sendBroadcast('chat', { id: `${selfKey.slice(0, 8)}-${now()}`, senderKey: selfKey, nickname: myNickname(), text: clean });
      return clean;
    },
    // 이모지 리액션을 같은 방에 보낸다(허용 목록 밖이거나 방에 들어가기 전이면 보내지 않는다).
    // 내 화면의 이모지는 부른 쪽(world-view)이 먼저 띄우므로, 여기서는 남에게만 보낸다.
    sendReaction(emoji) {
      if (!room || !isReaction(emoji)) return null;
      room.sendBroadcast('reaction', { emoji, senderKey: selfKey });
      return emoji;
    },
    // 그릴 때마다 부른다. 내 상태가 바뀌었고 2초가 지났을 때만 보낸다.
    tick() {
      const changed = !sameState(buildState(getMine()), lastSent);
      if (shouldSend({ lastAt, now: now(), changed })) send();
    },
    dispose() {
      alive = false;
      room?.leave();
      room = null;
    },
  };
}
