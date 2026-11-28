// 목소리 모임의 규칙(화면·브라우저와 무관, spec R32). 누구와 연결할지 정하고, 받은 연결 신호를 검사한다.
// 소리는 사람끼리 직접 오가고(서버 저장 없음), 여기서는 "연결 상대"와 "연결 신호의 모양"만 다룬다(ADR 0003).
export const VOICE_MAX_PEERS = 9; // 모임터는 10명이 정원이라 내 몫은 9명
const KINDS = new Set(['offer', 'answer', 'ice']);
const MAX_SIGNAL_BYTES = 12000;   // 연결 신호는 작다(이보다 크면 의심스러워 버린다)

// 내가 모임터에 앉아 목소리를 켰을 때, 같은 모임터에 앉아 목소리를 켠 사람의 접속 이름표 목록(최대 9명).
export function eligiblePeers({ mySpot, myVoice, peers }) {
  if (!myVoice || mySpot?.kind !== 'circle') return [];
  return peers
    .filter((peer) => peer.mode !== 'walking' && peer.spot?.kind === 'circle' && peer.voice === true)
    .map((peer) => peer.key)
    .sort()
    .slice(0, VOICE_MAX_PEERS);
}

// 두 사람이 서로를 찾았을 때 누가 먼저 연결을 제안할지: 접속 이름표가 작은 쪽(서로 동시에 제안해 꼬이는 것을 막는다)
export const isInitiator = (selfKey, peerKey) => selfKey < peerKey;

// 받은 연결 신호를 읽는다. 나에게 온 것이고 모양이 맞을 때만 돌려주고, 아니면 null.
export function parseSignal(raw, selfKey) {
  if (!raw || typeof raw !== 'object') return null;
  const { from, to, kind, data } = raw;
  if (typeof from !== 'string' || typeof to !== 'string' || to !== selfKey || from === selfKey || !KINDS.has(kind)) return null;
  if (JSON.stringify(data ?? null).length > MAX_SIGNAL_BYTES) return null;
  return { from, to, kind, data: data ?? null };
}
