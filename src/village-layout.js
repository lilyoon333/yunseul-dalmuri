// 마을 배치 데이터(화면과 무관). x는 오른쪽, z는 화면 쪽(+). 처음 카메라는 +x,+z에서 마을을 내려다본다.
import { facingTo, distanceToPolyline } from './geo2d.js';

// 시작 위치는 입구 길 위, 광장에서 조금 떨어진 곳이다(카메라가 울타리 안쪽에서 시작하도록 가장자리보다 안쪽).
export const VILLAGE = { radius: 26, walkRadius: 23, spawn: { x: 0, z: 8 } };
export const PLAZA = { x: 0, z: 0, radius: 4.2 };
export const POND = { x: -11, z: -8, radius: 6.5 };
export const PATH_WIDTH = 2.4;

// 길(꺾은선). 광장에서 벤치·텐트 쪽으로 뻗는다.
export const PATHS = [
  [{ x: 0, z: 15 }, { x: 0, z: 3.5 }],                                   // 입구 길
  [{ x: 3.5, z: -2 }, { x: 9, z: -5.5 }, { x: 12, z: -9.5 }],            // 북동 텐트 길
  [{ x: 4, z: 1.5 }, { x: 11, z: 3.5 }, { x: 16, z: 5.3 }],              // 동쪽 텐트 길
  [{ x: 4.1, z: -0.3 }, { x: 10, z: -2.2 }, { x: 16.4, z: -3.4 }],       // 동북동 텐트 길
  [{ x: 0, z: 9 }, { x: 5, z: 11 }, { x: 9.4, z: 13 }],                  // 남동 텐트 길
  [{ x: -4, z: -1.5 }, { x: -5.8, z: -2.4 }],                            // 연못 쪽 짧은 길
];

const facing = (item, target) => facingTo(item, target);
const plazaCenter = { x: PLAZA.x, z: PLAZA.z };
const pondCenter = { x: POND.x, z: POND.z };

const bench = (id, x, z, target) => ({ id, x, z, facing: facing({ x, z }, target) });
export const BENCHES = [
  bench('bench-1', -3.1, -5.1, pondCenter),
  bench('bench-2', -12.5, 0.3, pondCenter),
  bench('bench-3', -19.3, -6.5, pondCenter),
  bench('bench-4', -16.4, -14.4, pondCenter),
  bench('bench-5', -5.5, 6.5, plazaCenter),
  bench('bench-6', 6.5, 7.5, plazaCenter),
];

const tent = (id, x, z) => ({ id, x, z, facing: facing({ x, z }, plazaCenter) });
export const TENTS = [tent('tent-1', 14, -12), tent('tent-2', 19, -4), tent('tent-3', 19, 7), tent('tent-4', 11, 15)];

// 달빛 그네: 연못을 바라보고 앉는 나무 그네. 통나무 자리(모임터)와 함께 앉아 쉬는 곳이다.
// 연못 남쪽 트인 풀밭에 두어, 앉으면 연못과 달이 한눈에 보이고 나무에 가리지 않는다.
export const SWING = { id: 'swing-1', x: -5.5, z: -16, facing: facing({ x: -5.5, z: -16 }, pondCenter) };
// 그네 앞에 서는 자리(일어날 때 쓴다). 그네가 바라보는 쪽이다.
export const swingFront = (distance = 1.9) => ({ x: SWING.x + Math.sin(SWING.facing) * distance, z: SWING.z + Math.cos(SWING.facing) * distance });

// 달빛 우체통: 입구 길가에 서서 지친 마음에 위로 한 마디를 건넨다.
export const MAILBOX = { id: 'mailbox-1', x: 3.2, z: 11.4, facing: facing({ x: 3.2, z: 11.4 }, plazaCenter) };

export const CHIME = { id: 'chime-1', x: -18, z: 5 };
export const chimeFront = () => ({ x: CHIME.x + 1.4, z: CHIME.z + 2.4 }); // 풍경을 흔들러 서는 자리

const BENCH_R = 1.1;
const TENT_R = 2;
const SWING_R = 1.5;   // 그네 기둥과 의자가 차지하는 자리
const MAILBOX_R = 0.5;
const CHIME_R = 0.9;
const POND_R = POND.radius + 0.4; // 연못가 돌과 갈대까지 포함
const FRONT = { bench: 1.6, tent: 2.3 };

const front = (item, distance) => ({ x: item.x + Math.sin(item.facing) * distance, z: item.z + Math.cos(item.facing) * distance });
export const benchSeat = (item) => ({ x: item.x, z: item.z });
export const tentDoor = (item) => front(item, FRONT.tent);

// 미니 카페: 폭 3.6·깊이 2.8의 작은 가게. 카운터가 광장 쪽으로 열려 있고 알바생이 안에 서 있다.
export const CAFE_SCALE = 2; // 3D 모델·부딪힘·가게 앞 자리를 한 번에 키우는 배율
const CAFE_R = 2.3 * CAFE_SCALE;
const CAFE_FRONT = 3.2 * CAFE_SCALE; // 카페 중심에서 가게 앞(손님이 서는 곳)까지
export const CAFE = { id: 'cafe-1', x: -13.5, z: 12.5, facing: facing({ x: -13.5, z: 12.5 }, plazaCenter) };
export const cafeFront = () => front(CAFE, CAFE_FRONT);

// 모임터(spec R30): 광장 북쪽 빈터의 모닥불 둘레에 자리 10개가 같은 간격의 원으로 놓여 가운데를 바라본다.
const SEAT_COUNT = 10;
const SEAT_R = 0.55;
const FIRE_R = 0.9;
export const MEETING = { id: 'circle-1', x: 2, z: -15.5, radius: 3.1 }; // 10자리 사이로 지나갈 수 있는 간격이 되게 반지름 3.1
export const MEETING_SEATS = Array.from({ length: SEAT_COUNT }, (_, index) => {
  const angle = (index / SEAT_COUNT) * Math.PI * 2;
  return {
    id: `${MEETING.id}-seat-${index}`,
    x: MEETING.x + Math.sin(angle) * MEETING.radius,
    z: MEETING.z + Math.cos(angle) * MEETING.radius,
    facing: angle + Math.PI, // 가운데(모닥불)를 바라본다
  };
});

// 모임터 자리에 앉으러 갈 때 먼저 서는 곳: 자리 뒤쪽(원 바깥). 자리와 모닥불이 고리를 이뤄서 안쪽으로는 들어갈 수 없다.
export const seatApproach = (seat) => ({ x: seat.x - Math.sin(seat.facing) * 1.3, z: seat.z - Math.cos(seat.facing) * 1.3 });

// 소원 나무: 광장 한가운데의 크리스마스 트리. 입구 길(+z)에서 오는 사람이 마주 보는 쪽에 선다.
const WISH_TREE_R = 1.0;
const WISH_TREE_FRONT = 2.1;
export const WISH_TREE = { id: 'wish-tree-1', x: PLAZA.x, z: PLAZA.z };
export const wishTreeFront = () => ({ x: WISH_TREE.x, z: WISH_TREE.z + WISH_TREE_FRONT });

// 벤치 앞·텐트 문 앞에는 앉고 들어갈 자리를 비워 둔다.
export function keepClearCircles() {
  return [
    ...BENCHES.map((b) => ({ id: b.id, ...front(b, FRONT.bench), r: 1.1 })),
    { id: SWING.id, x: SWING.x, z: SWING.z, r: 3.1 }, // 그네 둘레에는 나무·꽃이 자라지 않게 넓게 비운다
    { id: MAILBOX.id, x: MAILBOX.x, z: MAILBOX.z, r: 1.5 },
    ...TENTS.map((t) => ({ id: t.id, ...front(t, FRONT.tent), r: 1.4 })),
    { id: CAFE.id, ...cafeFront(), r: 2.2 }, // 가게 앞마당: 나무가 가게를 가리지 않게 넓게 비운다
    { id: WISH_TREE.id, ...wishTreeFront(), r: 1.4 },
    { id: MEETING.id, x: MEETING.x, z: MEETING.z, r: MEETING.radius + 2 }, // 모임터 둘레(나무·꽃이 자라지 않게)
  ];
}

export function fixedObstacles() {
  return [
    { kind: 'pond', id: 'pond', x: POND.x, z: POND.z, r: POND_R },
    ...BENCHES.map((b) => ({ kind: 'bench', id: b.id, x: b.x, z: b.z, r: BENCH_R })),
    ...TENTS.map((t) => ({ kind: 'tent', id: t.id, x: t.x, z: t.z, r: TENT_R })),
    { kind: 'swing', id: SWING.id, x: SWING.x, z: SWING.z, r: SWING_R },
    { kind: 'mailbox', id: MAILBOX.id, x: MAILBOX.x, z: MAILBOX.z, r: MAILBOX_R },
    { kind: 'chime', id: CHIME.id, x: CHIME.x, z: CHIME.z, r: CHIME_R },
    { kind: 'cafe', id: CAFE.id, x: CAFE.x, z: CAFE.z, r: CAFE_R },
    { kind: 'wish-tree', id: WISH_TREE.id, x: WISH_TREE.x, z: WISH_TREE.z, r: WISH_TREE_R },
    { kind: 'fire', id: MEETING.id, x: MEETING.x, z: MEETING.z, r: FIRE_R },
    ...MEETING_SEATS.map((seat) => ({ kind: 'circle-seat', id: MEETING.id, x: seat.x, z: seat.z, r: SEAT_R })),
  ];
}

// 등불: 길을 따라 6칸마다 양옆을 번갈아 세운다(시설이나 연못과 겹치면 건너뛴다).
function lanternsAlongPaths() {
  const lanterns = [];
  const blocked = fixedObstacles();
  PATHS.forEach((path) => {
    for (let i = 1; i < path.length; i += 1) {
      const [from, to] = [path[i - 1], path[i]];
      const length = Math.hypot(to.x - from.x, to.z - from.z);
      const normal = { x: -(to.z - from.z) / length, z: (to.x - from.x) / length };
      for (let d = 1.5, side = 1; d < length; d += 6, side = -side) {
        const t = d / length;
        const point = { x: from.x + (to.x - from.x) * t + normal.x * 1.8 * side, z: from.z + (to.z - from.z) * t + normal.z * 1.8 * side };
        const free = blocked.every((o) => Math.hypot(point.x - o.x, point.z - o.z) >= o.r + 0.3);
        const clearOfOtherPaths = PATHS.every((p) => p === path || distanceToPolyline(point, p) > PATH_WIDTH / 2 + 0.2);
        if (free && clearOfOtherPaths && Math.hypot(point.x - PLAZA.x, point.z - PLAZA.z) > PLAZA.radius + 0.5) lanterns.push(point);
      }
    }
  });
  return lanterns;
}

export const LANTERNS = lanternsAlongPaths();
