// 쉼 타이머 계산. 남은 시간은 "끝나는 시각 - 지금"으로 구해서,
// 앱을 다른 화면으로 바꿨다 돌아와도 실제로 흐른 시간만큼 줄어 있다.
import { isAllowedMinutes } from './timer-options.js';

const MINUTE_MS = 60_000;

export function startTimer(minutes, now) {
  if (!isAllowedMinutes(minutes)) {
    throw new RangeError(`허용하지 않는 시간이에요: ${String(minutes)}`);
  }
  return { startedAt: now, endsAt: now + minutes * MINUTE_MS };
}

export function remainingMs(timer, now) {
  return Math.max(0, timer.endsAt - now);
}

export function isFinished(timer, now) {
  return now >= timer.endsAt;
}

// 올림해서 보여 준다(0.3초 남았어도 "0:01"). 5분 타이머가 시작하자마자 "4:59"가 되지 않게.
export function formatRemaining(ms) {
  const totalSeconds = Math.ceil(Math.max(0, ms) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}
