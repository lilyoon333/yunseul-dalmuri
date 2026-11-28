// 같은 방 사람들에게 보내는 내 상태(화면과 무관). 동물 종류·닉네임·위치·모습만 있고, 이름·기록은 없다(ADR 0001).
// 받은 상태는 믿지 않고 항상 읽어서 바로잡는다(없는 동물, 마을 밖 위치, 이상한 닉네임).
import { ANIMALS } from './animals.js';
import { cleanNickname } from './nickname.js';
import { phraseAt } from './chat-lines.js';
import { drinkCode, drinkFromCode } from './drinks.js';
import { BENCHES, TENTS, MEETING_SEATS, VILLAGE } from './village-layout.js';

export const SEND_EVERY_MS = 2000; // 걷는 위치는 한 사람당 2초에 한 번 이하로만 보낸다(실시간 한도 안)
const MODES = new Set(['walking', 'seated', 'resting']);
const round1 = (value) => Math.round(value * 10) / 10;

// greetCount: 인사한 횟수. 늘어나면 다른 사람 화면에서 내 동물이 고개를 숙인다(spec R22).
// say: { index, count } 모임터 인사말 번호와 말한 횟수(늘어나면 다른 사람 화면에 말풍선이 뜬다, spec R31). 글자는 보내지 않는다.
// voice: 목소리를 켰는지(spec R32). 켠 사람끼리만 서로 연결한다.
// drink: 손에 든 따뜻한 음료의 번호(1부터, 0은 없음). 모르는 번호는 받는 쪽이 무시한다.
export function buildState({ animalId, nickname, x, z, mode, spot, greetCount = 0, say = { index: -1, count: 0 }, voice = false, drink = null }) {
  return { a: animalId, n: nickname, x: round1(x), z: round1(z), m: mode, s: spot ?? null, b: greetCount, p: say.index, q: say.count, v: voice ? 1 : 0, d: drinkCode(drink) };
}

function readSpot(spot) {
  if (!spot) return null;
  const list = { tent: TENTS, bench: BENCHES, circle: MEETING_SEATS }[spot.kind];
  return list && Number.isInteger(spot.index) && list[spot.index] ? { kind: spot.kind, index: spot.index } : null;
}

// 이상하면 null. 위치는 마을 걷는 범위 안으로 끌어온다.
export function readState(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (!ANIMALS.some((animal) => animal.id === raw.a)) return null;
  if (!Number.isFinite(raw.x) || !Number.isFinite(raw.z)) return null;
  const reach = Math.hypot(raw.x, raw.z);
  const pull = reach > VILLAGE.walkRadius ? VILLAGE.walkRadius / reach : 1;
  return {
    animalId: raw.a,
    nickname: cleanNickname(raw.n),
    x: raw.x * pull,
    z: raw.z * pull,
    mode: MODES.has(raw.m) ? raw.m : 'walking',
    spot: readSpot(raw.s),
    greetCount: Number.isInteger(raw.b) && raw.b >= 0 ? raw.b : 0,
    say: { index: phraseAt(raw.p) === null ? null : raw.p, count: Number.isInteger(raw.q) && raw.q >= 0 ? raw.q : 0 },
    voice: raw.v === 1,
    drink: drinkFromCode(raw.d),
  };
}

export const shouldSend = ({ lastAt, now, changed }) => changed && now - lastAt >= SEND_EVERY_MS;
