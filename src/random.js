// 씨앗이 있는 난수. 씨앗이 같으면 언제나 같은 값이 차례로 나와서, 마을 배치가 누가 열어도 같다.
export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}
