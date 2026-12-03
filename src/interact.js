// 벤치·텐트 쓰기 규칙(화면과 무관): 어디를 눌렀는지 알아내고, 내 상태(걷기 → 가는 중 → 앉음 → 쉬는 중)를 바꾼다.
// 상태 이름: walking(걷는 중), approaching(자리로 가는 중), seated(벤치에 앉음 또는 텐트 안), resting(쉬는 중)

// 눌린 바닥이 시설 중심에서 이만큼 안이면 그 시설을 누른 것으로 본다.
// 폰 화면에서는 벤치가 작게 보여서, 벤치 모양(폭 약 1.9)보다 조금 넉넉하게 잡는다.
export const REACH = { bench: 2.0, tent: 2.8, circle: 1.1, swing: 1.8 };
// 이만큼 가까이 와 있으면 도착한 것으로 본다(앞에 연못·나무가 있어도 가장 가까운 곳까지만 갈 수 있어서 넉넉하게).
export const ARRIVE = { bench: 2.9, tent: 3.4, circle: 2.0, swing: 2.4 };

const asSpot = (kind, item, index) => ({ kind, id: item.id, x: item.x, z: item.z, facing: item.facing, index });

// 누른 곳(x, z)에서 가장 가까운 벤치·텐트·그네. 이미 누가 쓰는 곳(occupied의 id)은 제외한다.
export function findSpot(point, { benches, tents, seats = [], swings = [] }, occupied = new Set()) {
  const candidates = [
    ...benches.map((bench, index) => asSpot('bench', bench, index)),
    ...tents.map((tent, index) => asSpot('tent', tent, index)),
    ...seats.map((seat, index) => asSpot('circle', seat, index)), // 모임터 자리
    ...swings.map((swing, index) => asSpot('swing', swing, index)), // 달빛 그네
  ];
  let best = null;
  let bestDistance = Infinity;
  for (const spot of candidates) {
    const distance = Math.hypot(point.x - spot.x, point.z - spot.z);
    if (distance <= REACH[spot.kind] && distance < bestDistance && !occupied.has(spot.id)) {
      best = spot;
      bestDistance = distance;
    }
  }
  return best;
}

// 화면에서 벤치·텐트 모양을 직접 맞힌 결과(종류와 번호)로 그 시설을 찾는다.
// 지붕처럼 땅보다 높은 곳을 누르면 바닥 좌표는 시설 뒤쪽으로 빗나가서, 바닥만 보면 누른 시설을 놓친다.
export function spotFromHit(hit, { benches, tents, seats = [], swings = [] }) {
  if (!hit || !['bench', 'tent', 'circle', 'swing'].includes(hit.kind)) return null;
  const item = ({ bench: benches, tent: tents, circle: seats, swing: swings })[hit.kind][hit.index];
  return item ? asSpot(hit.kind, item, hit.index) : null;
}

export function initialState() {
  return { mode: 'walking', spot: null };
}

// event: select(spot) · walk · arrive · start · finish · stand. 맞지 않는 순서의 신호는 상태를 그대로 둔다.
export function reduce(state, event, occupied = new Set()) {
  const { mode } = state;
  switch (event.type) {
    case 'select':
      return (mode === 'walking' || mode === 'approaching') && !occupied.has(event.spot.id)
        ? { mode: 'approaching', spot: event.spot } : state;
    case 'walk':
      return mode === 'walking' || mode === 'approaching' ? { mode: 'walking', spot: null } : state;
    case 'arrive':
      return mode === 'approaching' ? { mode: 'seated', spot: state.spot } : state;
    case 'start':
      return mode === 'seated' ? { mode: 'resting', spot: state.spot } : state;
    case 'finish': // 쉼이 끝나거나 그만두면 다시 앉은 상태로(한 번 더 쉬기 쉽게)
      return mode === 'resting' ? { mode: 'seated', spot: state.spot } : state;
    case 'stand':
      return mode === 'seated' ? { mode: 'walking', spot: null } : state;
    default:
      return state;
  }
}
