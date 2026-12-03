// 달무리 연결(마을 화면용): 초대 키가 있을 때만 같은 방 사람들과 함께하고, 모임터에서는 목소리 모임도 이어 준다.
// 방 정하기·상태 보내기는 together-flow.js, 목소리는 voice/voice-chat.js, 3D는 world(scene.js)가 맡고 여기는 이어 주기만 한다.
import { SUPABASE } from '../config.js';
import { createRealtime } from '../realtime.js';
import { createTogetherFlow, readInviteKey, hasBrokenInviteKey, BROKEN_LINK_NOTICE } from '../together-flow.js';
import { shouldYieldSeat } from '../seat-conflict.js';
import { createVoiceChat } from '../voice/voice-chat.js';
import { browserVoiceTools } from '../voice/voice-browser.js';

// getFlow(): 쉼 흐름(rest-flow). getExtra(): { greetCount, say } 내가 한 인사·인사말. chat: 모임터 시트가 쓰는 { say, voice }.
// onChat({ id, senderKey, nickname, text }): 같은 방 사람이 보낸 채팅.
// onReaction({ senderKey, emoji }): 같은 방 사람이 보낸 이모지 리액션.
// onJoin({ nickname, animalId }): 같은 방에 새로 들어온 사람(내 첫 입장과 이미 있던 사람은 빼고).
// 혼자 마을이면 null, 연결을 시작했으면 { tick, sendChat, sendReaction, dispose }를 돌려준다.
export function startTogether({ hud, world, root, getFlow, animalId, nickname, getExtra, chat, onChat = () => {}, onReaction = () => {}, onJoin = () => {} }) {
  const key = readInviteKey(location.search);
  if (!key) {
    if (hasBrokenInviteKey(location.search)) hud.setPeople(BROKEN_LINK_NOTICE); // 혼자 마을은 그대로 쓸 수 있다
    return null;
  }
  const selfKey = crypto.randomUUID();
  const tools = browserVoiceTools();
  let lastPeers = [];
  let seenPeers = null; // 첫 사람 목록은 "이미 있던 사람"이라 알리지 않고 기준으로만 쓴다
  let together = null;

  const voice = tools.supported ? createVoiceChat({
    selfKey, send: (signal) => together?.signal(signal), ...tools,
    onStatus: (text) => { const line = root.querySelector('.voice-status'); if (line) line.textContent = text; },
  }) : null;

  // 앉은 자리·다른 사람이 바뀔 때마다 목소리 연결을 맞춘다. 모임터에서 일어나면 목소리는 바로 꺼진다.
  let lastVoiceKey = '';
  function syncVoice() {
    if (!voice) return;
    const { spot } = getFlow().getState();
    if (voice.isOn() && spot?.kind !== 'circle') voice.stop();
    voice.sync({ mySpot: spot, peers: lastPeers });
  }

  const getMine = () => {
    const { mode, spot } = getFlow().getState();
    const me = world.getPlayerPosition();
    const resting = mode === 'seated' || mode === 'resting';
    return {
      animalId, nickname, x: me.x, z: me.z, mode: resting ? mode : 'walking', ...getExtra(),
      spot: resting && spot ? { kind: spot.kind, index: spot.index } : null, voice: voice?.isOn() ?? false,
      drink: world.getDrink(),
    };
  };

  // 다른 사람 목록이 바뀔 때: 그리고, 같은 자리를 동시에 골랐다면 한 쪽이 양보한다
  const onPeers = (peers) => {
    if (seenPeers) {
      peers.filter((peer) => !seenPeers.has(peer.key)).forEach((peer) => onJoin({ nickname: peer.nickname, animalId: peer.animalId }));
    }
    seenPeers = new Set(peers.map((peer) => peer.key));
    lastPeers = peers;
    world.setPeers(peers);
    const { spot } = getFlow().getState();
    if (shouldYieldSeat({ mySpot: spot, selfKey, peers })) getFlow().yieldSeat();
    syncVoice();
  };

  together = createTogetherFlow({
    realtime: createRealtime({ url: SUPABASE.url.replace('https', 'wss'), key: SUPABASE.key }),
    key, getMine, selfKey, onPeers, onStatus: hud.setPeople, onSignal: (signal) => voice?.handleSignal(signal), onChat, onReaction,
  });

  if (voice) {
    chat.voice = {
      isOn: voice.isOn,
      async toggle() {
        if (voice.isOn()) voice.stop();
        else if (await voice.start()) syncVoice();
        return voice.isOn();
      },
    };
  }

  return {
    tick() {
      together.tick();
      const { spot } = getFlow().getState();
      const state = `${spot?.id ?? ''}|${voice?.isOn() ?? false}`;
      if (state !== lastVoiceKey) { // 내가 앉거나 일어나거나 목소리를 켜고 끌 때
        lastVoiceKey = state;
        syncVoice();
      }
    },
    // 자유 채팅을 같은 방에 보낸다(방에 아직 못 들어갔으면 보내지 않고 null)
    sendChat: (text) => together.sendChat(text),
    // 이모지 리액션을 같은 방에 보낸다(방에 아직 못 들어갔으면 보내지 않고 null)
    sendReaction: (emoji) => together.sendReaction(emoji),
    dispose() {
      voice?.stop();
      together.dispose();
    },
  };
}
