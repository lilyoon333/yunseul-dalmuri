// 달무리 방 배정(화면과 무관). 한 방은 30명까지이고, 가득 차면 다음 방으로 간다. 방 이름은 초대 키로 만들어서 키를 모르면 같은 방에 못 들어온다.
export const ROOM_CAPACITY = 30;
export const MAX_ROOMS = 6; // 무료 한도(동시 접속 200명) 안에서 방 6개까지

// counts: 방 번호 순서(1번 방부터)대로 지금 있는 사람 수. 자리 있는 첫 방 번호를 돌려주고, 모두 가득이면 null.
export function pickRoom(counts) {
  for (let room = 1; room <= MAX_ROOMS; room += 1) {
    if ((counts[room - 1] ?? 0) < ROOM_CAPACITY) return room;
  }
  return null;
}

export const roomTopic = (key, room) => `realtime:room-${key}-${room}`;
