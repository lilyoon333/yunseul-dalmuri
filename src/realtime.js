// Supabase 실시간(웹소켓) 연결: 같은 방에 있는 사람들의 "접속 상태(presence)"만 주고받는다. 새 라이브러리 없이 필요한 메시지만 직접 쓴다.
// 서버 메시지 모양은 여기서만 알고, 바깥에는 "다른 사람 목록 [{ key, state }]"만 준다. 접속 상태는 연결이 끊기면 서버에서 사라지고 어디에도 남지 않는다.
export const HEARTBEAT_MS = 25000;

export function createRealtime({
  url, key, WebSocketImpl = globalThis.WebSocket, setTimer = setInterval, clearTimer = clearInterval,
}) {
  // selfKey: 내 접속 이름표(무작위, 이름 아님). onPeers: 나를 뺀 다른 사람 목록이 바뀔 때. onStatus: 'joined' | 'closed'
  // onBroadcast(event, payload): 같은 방 사람이 보낸 연결 신호 등(목소리 모임, spec R32). 서버에 남지 않는 일회성 메시지다.
  function joinRoom({ topic, selfKey, onPeers, onStatus = () => {}, onBroadcast = () => {} }) {
    const socket = new WebSocketImpl(`${url}/realtime/v1/websocket?apikey=${key}&vsn=1.0.0`);
    const present = new Map(); // 접속 이름표 → 가장 최근 상태
    let ref = 0;
    let joined = false;
    let synced = false; // 서버가 사람 목록(presence_state)을 한 번 보냈는지
    let timer = null;

    const send = (message) => socket.send(JSON.stringify({ ...message, ref: String(++ref), join_ref: '1' }));
    const publish = () => onPeers([...present].filter(([id]) => id !== selfKey).map(([id, state]) => ({ key: id, state })));
    const latest = (entry) => entry.metas[entry.metas.length - 1];

    function onMessage({ data }) {
      const { topic: from, event, payload } = JSON.parse(data);
      if (from !== topic) return;
      if (event === 'broadcast') {
        onBroadcast(payload.event, payload.payload);
      } else if (event === 'phx_reply' && payload.status === 'ok' && !joined) {
        joined = true;
        onStatus('joined');
      } else if (event === 'presence_state') {
        present.clear();
        Object.entries(payload).forEach(([id, entry]) => present.set(id, latest(entry)));
        synced = true;
        publish();
      } else if (event === 'presence_diff') {
        Object.keys(payload.leaves ?? {}).forEach((id) => present.delete(id));
        Object.entries(payload.joins ?? {}).forEach(([id, entry]) => present.set(id, latest(entry)));
        // 서버는 "내가 들어왔다"는 알림을 사람 목록보다 먼저 보낸다. 목록을 받기 전에 알리면 방이 비어 보여서 정원(30명) 판단이 틀린다.
        if (synced) publish();
      }
    }

    socket.onopen = () => {
      // self: false — 내가 보낸 브로드캐스트는 서버가 나에게 돌려주지 않는다(채팅이 두 번 보이지 않게).
      send({ topic, event: 'phx_join', payload: { config: { broadcast: { ack: false, self: false }, presence: { key: selfKey }, private: false }, access_token: key } });
      timer = setTimer(() => send({ topic: 'phoenix', event: 'heartbeat', payload: {} }), HEARTBEAT_MS);
    };
    socket.onmessage = onMessage;
    socket.onclose = () => {
      clearTimer(timer);
      onStatus('closed');
    };
    socket.onerror = () => {}; // 오류 뒤에는 close가 오므로 거기서 알린다(끊겨도 혼자 마을은 계속 쓸 수 있다)

    return {
      // 내 상태를 보낸다. 방에 들어가기 전에는 보내지 않는다(들어간 뒤 다시 부르면 된다).
      track(state) {
        if (joined) send({ topic, event: 'presence', payload: { type: 'presence', event: 'track', payload: state } });
      },
      // 같은 방 사람들에게 일회성 메시지를 보낸다. 방에 들어가기 전에는 보내지 않는다.
      sendBroadcast(name, message) {
        if (joined) send({ topic, event: 'broadcast', payload: { type: 'broadcast', event: name, payload: message } });
      },
      leave() {
        clearTimer(timer);
        if (joined) send({ topic, event: 'phx_leave', payload: {} }); // 서버가 바로 "나갔다"고 다른 사람에게 알리게
        socket.close();
      },
    };
  }

  return { joinRoom };
}
