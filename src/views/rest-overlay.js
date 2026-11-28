// VL_0110·VL_0120 쉬는 중: 숨쉬기 안내, 남은 시간, 그만하기만 보인다(spec R4). 소리 버튼은 소리 단계에서 더한다.
import { el } from '../dom.js';
import { startTimer, remainingMs, isFinished, formatRemaining } from '../timer.js';
import { breathAt, circleScale } from '../breath.js';
import { keepScreenOn } from '../wake-lock.js';
import { renderSoundPanel } from './sound-panel.js';

// onBreath(0~1): 숨 쉬는 정도를 내 동물에게 알려 몸이 같이 부풀게 한다.
// sound: { box, earphone }. 소리는 꺼진 채 시작하고 사용자가 "소리" 버튼으로 직접 켠다(spec R6).
export function renderRestOverlay({ minutes, reduced, sound, onBreath, onFinish, onStop }) {
  const timer = startTimer(minutes, Date.now());
  const releaseScreen = keepScreenOn();
  let alive = true;
  let shownClock = '';

  const label = el('p', { className: 'breath-label' });
  const ring = el('div', { className: 'rest-ring', 'aria-hidden': 'true' });
  const clock = el('p', { className: 'clock', role: 'timer' });
  const stop = el('button', { type: 'button', className: 'quiet rest-stop', text: '그만하기' });

  function leave(next) {
    if (!alive) return;
    alive = false;
    closePanel();
    releaseScreen();
    next();
  }

  function paint(now) {
    const state = breathAt(now - timer.startedAt);
    ring.style.setProperty('--orb-scale', circleScale(state.scale, reduced).toFixed(3));
    if (label.textContent !== state.label) label.textContent = state.label;
    const text = formatRemaining(remainingMs(timer, now));
    if (text !== shownClock) {
      shownClock = text;
      clock.textContent = text;
    }
    onBreath(state.scale);
  }

  function tick() {
    if (!alive) return;
    const now = Date.now();
    if (isFinished(timer, now)) {
      leave(onFinish);
      return;
    }
    paint(now);
    requestAnimationFrame(tick);
  }

  const soundButton = el('button', { type: 'button', className: 'quiet rest-sound', text: '소리' });
  let panel = null;
  const closePanel = () => { panel?.remove(); panel = null; };
  soundButton.addEventListener('click', () => {
    if (panel) return closePanel();
    panel = renderSoundPanel({
      selected: sound.box.selected(), noticeSeen: sound.earphone.hasSeen(),
      onChoose: sound.box.choose, onSeen: sound.earphone.markSeen, onClose: closePanel,
    });
    node.append(panel);
  });

  stop.addEventListener('click', () => leave(onStop));
  requestAnimationFrame(tick);

  const node = el('div', { className: 'rest-overlay' }, [
    el('h2', { className: 'visually-hidden', tabindex: '-1', 'data-autofocus': '', text: '쉬는 중' }),
    label,
    ring,
    clock,
    soundButton,
    stop,
  ]);
  return { node, dispose: () => leave(() => {}) };
}
