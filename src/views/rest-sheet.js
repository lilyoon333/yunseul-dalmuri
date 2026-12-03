// VL_0105_B 쉼 준비: 벤치에 앉거나 텐트에 들어가면 아래에서 올라오는 시트. 타이머를 고르고 시작한다.
import { el } from '../dom.js';
import { TIMER_MINUTES, DEFAULT_MINUTES } from '../timer-options.js';
import { PHRASES } from '../chat-lines.js';

const TITLES = { bench: '벤치에 앉았어요', tent: '텐트 안이에요', circle: '모닥불 앞에 앉았어요', swing: '그네에 앉았어요' };
const LEAVE = { bench: '일어나기', tent: '나가기', circle: '일어나기', swing: '일어나기' };

function timerChoices(onChange) {
  const buttons = TIMER_MINUTES.map((minutes) => {
    const button = el('button', { type: 'button', className: 'chip', text: `${minutes}분` });
    button.addEventListener('click', () => onChange(minutes));
    return { minutes, button };
  });
  const group = el('div', { className: 'chips', role: 'group', 'aria-label': '쉬는 시간' }, buttons.map((item) => item.button));
  const mark = (selected) => buttons.forEach(({ minutes, button }) => button.setAttribute('aria-pressed', String(minutes === selected)));
  return { group, mark };
}

// onSay(번호): 모임터에서만 있다. 인사말 12개 버튼을 보여 준다(spec R31).
// 목소리 켜고 끄기: 눌러야만 켜지고(처음엔 꺼짐), 마이크 허용을 폰이 물어본다. 결과 안내는 .voice-status 줄에 나온다.
function voicePanel(voice) {
  if (!voice) return [];
  const button = el('button', { type: 'button', className: 'primary voice-toggle', 'aria-pressed': String(voice.isOn()), text: voice.isOn() ? '목소리 끄기' : '목소리 켜기' });
  const status = el('p', { className: 'lead voice-status', role: 'status', text: '' });
  let busy = false;
  button.addEventListener('click', async () => {
    if (busy) return; // 마이크 허용을 기다리는 동안 또 눌러도 한 번만
    busy = true;
    const on = await voice.toggle();
    busy = false;
    button.setAttribute('aria-pressed', String(on));
    button.textContent = on ? '목소리 끄기' : '목소리 켜기';
    if (on) status.textContent = '이어폰을 쓰면 룸메이트에게 방해가 되지 않아요.';
  });
  const note = el('p', { className: 'lead voice-note', text: '켜면 같이 앉은 사람과 직접 연결돼요. 서로의 인터넷 주소가 보일 수 있고, 소리는 저장되지 않아요.' });
  return [note, button, status];
}

function phraseButtons(onSay) {
  const buttons = PHRASES.map((phrase, index) => {
    const button = el('button', { type: 'button', className: 'chip say-chip', text: phrase });
    button.addEventListener('click', () => onSay(index));
    return button;
  });
  return el('div', { className: 'say-chips', role: 'group', 'aria-label': '인사말' }, buttons);
}

// onSay(번호), voice: 모임터에서만 있다. 인사말 12개 버튼(spec R31)과 목소리 켜고 끄기(R32)를 보여 준다.
// onStare(): 모임터에서만 있다. 모닥불만 조용히 바라보는 불멍 모드를 켠다.
export function renderRestSheet({ kind, onStart, onLeave, onSay, voice, onStare }) {
  let selected = DEFAULT_MINUTES;
  const choices = timerChoices((minutes) => {
    selected = minutes;
    choices.mark(selected);
  });
  choices.mark(selected);

  const start = el('button', { type: 'button', className: 'primary', text: '시작' });
  let started = false;
  start.addEventListener('click', () => {
    if (started) return; // 빠르게 두 번 눌러도 쉼은 한 번만 시작한다
    started = true;
    onStart(selected);
  });
  const leave = el('button', { type: 'button', className: 'quiet', text: LEAVE[kind] });
  leave.addEventListener('click', onLeave);

  const restPart = [el('p', { className: 'lead', text: '얼마나 쉴까요?' }), choices.group, start];

  // 모닥불 앞: 불만 바라보며 조용히 있는 불멍을 맨 위에 둔다
  const stare = onStare ? (() => {
    const button = el('button', { type: 'button', className: 'primary stare-start', text: '🔥 불멍하기' });
    button.addEventListener('click', onStare);
    return button;
  })() : null;

  // 모임터: 인사말이 먼저 보이고, 쉼 시간 고르기는 접어 둔다(시트가 화면을 가리지 않게)
  const body = onSay
    ? [
      ...(stare ? [stare, el('p', { className: 'lead', text: '불만 바라보며 조용히 쉬어요. 화면을 누르면 돌아와요.' })] : []),
      ...voicePanel(voice),
      el('p', { className: 'lead', text: '인사말을 눌러 건네요' }),
      phraseButtons(onSay),
      el('details', { className: 'rest-more' }, [el('summary', { text: '쉬는 시간 정하고 시작하기' }), el('div', { className: 'rest-more-body' }, restPart)]),
      leave,
    ]
    : [...(stare ? [stare] : []), ...restPart, leave];

  return el('section', { className: 'sheet', 'aria-label': '쉼 준비' }, [
    el('h2', { className: 'sheet-title', tabindex: '-1', 'data-autofocus': '', text: TITLES[kind] }),
    ...body,
  ]);
}
