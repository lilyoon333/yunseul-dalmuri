// 쉼 타이머 선택지(분). spec R2: 3·5·10분, 처음에는 5분이 골라져 있다.
export const TIMER_MINUTES = [3, 5, 10];
export const DEFAULT_MINUTES = 5;

export function isAllowedMinutes(value) {
  return TIMER_MINUTES.includes(value);
}
