// 목소리 모임(spec R32): 모임터에 앉아 목소리를 켠 사람끼리 사람 대 사람(WebRTC)으로 연결한다.
// 소리는 서버를 거치지 않고, 저장·녹음하지 않는다. 연결 신호만 같은 방의 실시간 연결로 오간다(ADR 0003).
// 브라우저 도구(연결·마이크·오디오 재생)는 바깥에서 받아서(createPeer 등) 테스트에서 가짜로 바꿀 수 있다.
import { eligiblePeers, isInitiator, parseSignal } from '../voice-signal.js';

// send(신호): 같은 방에 연결 신호를 보낸다. createPeer(): RTCPeerConnection 같은 것. getMicrophone(): 마이크 소리(허용을 물어본다).
// attachAudio(소리, 상대 이름표): 상대 소리를 재생하고, 멈추는 함수를 돌려준다. onStatus(글): 화면 안내.
export function createVoiceChat({ selfKey, send, createPeer, getMicrophone, attachAudio, onStatus = () => {} }) {
  let stream = null;
  let on = false;
  let allowed = new Set();             // 지금 연결해도 되는 사람들
  const links = new Map();             // 상대 이름표 → { peer, pending(아직 못 적용한 연결 후보), hasRemote, detach }

  function report() {
    const connected = [...links.values()].filter((link) => link.peer.connectionState === 'connected').length;
    onStatus(on ? `목소리 연결 ${connected}명` : '');
  }

  function close(key) {
    const link = links.get(key);
    if (!link) return;
    links.delete(key);
    link.detach?.();
    link.peer.close();
  }

  function open(key) {
    const peer = createPeer();
    const link = { peer, pending: [], hasRemote: false, detach: null };
    links.set(key, link);
    stream.getTracks().forEach((track) => peer.addTrack(track, stream));
    peer.ontrack = (event) => { link.detach?.(); link.detach = attachAudio(event.streams[0], key); };
    peer.onicecandidate = (event) => { if (event.candidate) send({ from: selfKey, to: key, kind: 'ice', data: event.candidate }); };
    peer.onconnectionstatechange = () => {
      if (peer.connectionState === 'failed') onStatus('이 사람과는 연결하지 못했어요(네트워크)');
      else report();
    };
    return link;
  }

  async function offerTo(key, link) {
    const offer = await link.peer.createOffer();
    await link.peer.setLocalDescription(offer);
    send({ from: selfKey, to: key, kind: 'offer', data: offer });
  }

  // 마이크를 켜고 시작한다. 폰이 허용을 물어보며, 허용하지 않으면 켜지지 않는다.
  async function start() {
    if (on) return true;
    try {
      stream = await getMicrophone();
    } catch {
      onStatus('마이크를 허용해 주세요. 허용하지 않으면 목소리를 켤 수 없어요.');
      return false;
    }
    on = true;
    report();
    return true;
  }

  function stop() {
    [...links.keys()].forEach(close);
    allowed = new Set();
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
    on = false;
    report();
  }

  // 앉은 자리나 다른 사람 상태가 바뀔 때마다 부른다: 연결할 사람과 끊을 사람을 맞춘다.
  function sync({ mySpot, peers }) {
    if (!on) return;
    allowed = new Set(eligiblePeers({ mySpot, myVoice: true, peers }));
    for (const key of [...links.keys()]) if (!allowed.has(key)) close(key);
    for (const key of allowed) {
      if (links.has(key)) continue;
      const link = open(key);
      if (isInitiator(selfKey, key)) offerTo(key, link);
    }
    report();
  }

  async function handleSignal(raw) {
    const signal = parseSignal(raw, selfKey);
    if (!on || !signal || !allowed.has(signal.from)) return; // 목소리를 켠 같은 모임터 사람의 신호만 받는다
    const link = links.get(signal.from) ?? open(signal.from);
    const { peer } = link;
    if (signal.kind === 'ice') {
      if (link.hasRemote) await peer.addIceCandidate(signal.data);
      else link.pending.push(signal.data);
      return;
    }
    await peer.setRemoteDescription(signal.data);
    link.hasRemote = true;
    for (const candidate of link.pending.splice(0)) await peer.addIceCandidate(candidate);
    if (signal.kind === 'offer') {
      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);
      send({ from: selfKey, to: signal.from, kind: 'answer', data: answer });
    }
  }

  return { start, stop, sync, handleSignal, isOn: () => on };
}
