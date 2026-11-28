// 소리 계획(화면·소리 장치와 무관). 어떤 소리를 고를 수 있는지, 윈드차임 음을 언제 어떤 높이로 울릴지 정한다.
// 소리 파일은 쓰지 않고 코드로 만들어 낸다(sound/synth.js). 그래서 저작권 문제가 없고 인터넷이 끊겨도 난다.
export const SOUNDS = [
  { id: 'rain', name: '빗소리' },
  { id: 'waves', name: '파도 소리' },
  { id: 'chime', name: '윈드차임' },
  { id: 'bell', name: '풍경' },
];

// 도·레·미·솔·라(펜타토닉): 어떻게 섞여도 어긋나지 않는 편안한 음계(높은 도부터)
export const CHIME_NOTES = [523.25, 587.33, 659.25, 783.99, 880];
const MIN_GAP = 0.6;  // 음과 음 사이 가장 짧은 간격(초)
const GAP_RANGE = 3.4; // 거기에 더해질 수 있는 무작위 간격

// 소리 고르기: 같은 걸 다시 누르면 끄고, 다른 걸 누르면 바꾼다.
export const toggleSound = (current, id) => (current === id ? null : id);

// [from, to) 구간에 울릴 윈드차임 음들. 첫 음은 from보다 0.4초 이상 뒤라서, 구간을 이어 만들어도 음이 겹치지 않는다.
export function makeChimeNotes(random, from, to) {
  const notes = [];
  let time = from + 0.4 + random() * GAP_RANGE;
  while (time < to) {
    notes.push({
      time,
      freq: CHIME_NOTES[Math.floor(random() * CHIME_NOTES.length)],
      strength: 0.35 + random() * 0.65,
    });
    time += MIN_GAP + random() * GAP_RANGE;
  }
  return notes;
}
