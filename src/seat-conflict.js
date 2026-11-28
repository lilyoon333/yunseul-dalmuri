// 같은 벤치·텐트를 두 사람이 거의 동시에 골랐을 때의 정리 규칙(화면과 무관).
// 서로 상대의 상태를 받으면 같은 규칙으로 판단해서, 접속 이름표가 더 작은 쪽이 먼저 앉은 사람이 되고 큰 쪽이 일어난다.
// mySpot: { kind, index } 또는 null, selfKey: 내 접속 이름표, peers: 다른 사람 목록(읽은 상태, key 포함).
export function shouldYieldSeat({ mySpot, selfKey, peers }) {
  if (!mySpot) return false;
  return peers.some((peer) => (
    peer.mode !== 'walking'
    && peer.spot?.kind === mySpot.kind
    && peer.spot?.index === mySpot.index
    && peer.key < selfKey
  ));
}
