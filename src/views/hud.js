// 마을 화면 위에 얹는 안내와 버튼: 나가기, 방명록, 밤 분위기(맑은 밤/눈 오는 밤), 뛰기(켜고 끄기), 점프, 인사,
// 든 음료 마시기, 이모지 리액션 바.
import { el } from '../dom.js';
import { createReactionBar } from './reaction-bar.js';

// showStats: 확인용(주소에 ?debug). 그릴 때마다 걸린 그리기 횟수와 초당 장면 수를 보여 준다.
// onRunToggle(켜짐 여부), onJump(): 폰에서는 키보드가 없어서 화면 버튼으로도 뛰고 점프할 수 있게 한다.
// onReact(이모지): 이모지 리액션 바. onSip(): 손에 든 따뜻한 음료를 다 마신다.
// onGuestbook(): 오늘의 방명록 시트를 연다. onSnowToggle(켜짐 여부): 눈 오는 밤 분위기를 켜고 끈다.
// onCozy(): 달밤 놀이 시트(풍등·종이배·스파클라·폴라로이드·우체통·그네)를 연다.
// onAsmr(켜짐 여부): 밤 ASMR(모닥불·밤바람·귀뚜라미)을 켜고 끈다. 실제로 켜졌는지 돌려준다.
export function createHud({ onExit, showStats, onRunToggle, onJump, onGreet, onLantern, onReact, onSip, onGuestbook, onSnowToggle, onCozy, onAsmr }) {
  const exit = el('button', { type: 'button', className: 'hud-button', text: '나가기' });
  exit.addEventListener('click', onExit);
  const stats = showStats ? el('p', { className: 'hud-stats' }) : null;
  const people = el('p', { className: 'hud-people', role: 'status', hidden: '' });

  // 작은 알약 버튼 두 개: 방명록과 밤 분위기. 나가기 옆 오른쪽 위에 나란히 둔다(아래 버튼들과 겹치지 않는다).
  const guestbook = el('button', { type: 'button', className: 'hud-pill', text: '📝 방명록' });
  guestbook.addEventListener('click', () => {
    onGuestbook();
    guestbook.blur(); // 초점이 남아 Space 점프 키가 이 버튼을 누르지 않게
  });
  // 지금 눌러서 바꿀 분위기를 보여 준다: 맑은 밤이면 "❄️ 눈 오는 밤", 눈이 오면 "🌙 맑은 밤".
  const snow = el('button', {
    type: 'button', className: 'hud-pill hud-snow', 'aria-pressed': 'false',
    text: '❄️ 눈 오는 밤', 'aria-label': '눈 오는 밤으로 바꾸기', title: '눈 오는 밤으로 바꾸기',
  });
  let snowing = false;
  snow.addEventListener('click', () => {
    snowing = !snowing;
    snow.setAttribute('aria-pressed', String(snowing));
    snow.textContent = snowing ? '🌙 맑은 밤' : '❄️ 눈 오는 밤';
    const label = snowing ? '맑은 밤으로 바꾸기' : '눈 오는 밤으로 바꾸기';
    snow.setAttribute('aria-label', label);
    snow.title = label;
    onSnowToggle(snowing);
    snow.blur();
  });

  // 달밤 놀이: 풍등·종이배·스파클라·폴라로이드·우체통·그네를 모은 작은 메뉴
  const cozy = el('button', { type: 'button', className: 'hud-pill hud-cozy', text: '🪄 놀이', 'aria-label': '달밤 놀이 열기', title: '달밤 놀이' });
  cozy.addEventListener('click', () => {
    onCozy?.();
    cozy.blur();
  });

  // 밤 ASMR: 모닥불 타닥타닥 + 밤바람·귀뚜라미. 켜져 있는 동안 금빛으로 보인다.
  const asmr = el('button', {
    type: 'button', className: 'hud-pill hud-asmr', 'aria-pressed': 'false',
    text: '🎧 ASMR', 'aria-label': '밤 소리 켜기', title: '밤 소리 켜기',
  });
  let asmrOn = false;
  asmr.addEventListener('click', () => {
    const on = Boolean(onAsmr?.(!asmrOn));
    asmrOn = on;
    asmr.setAttribute('aria-pressed', String(on));
    const label = on ? '밤 소리 끄기' : '밤 소리 켜기';
    asmr.setAttribute('aria-label', label);
    asmr.title = label;
    asmr.blur();
  });
  const pills = el('div', { className: 'hud-pills' }, [guestbook, cozy, asmr, snow]);
  const topRight = el('div', { className: 'hud-top-right' }, stats ? [pills, people, stats] : [pills, people]);
  const top = el('div', { className: 'hud-top' }, [exit, topRight]);

  const run = el('button', { type: 'button', className: 'hud-round', 'aria-pressed': 'false', text: '뛰기' });
  run.addEventListener('click', () => {
    const on = run.getAttribute('aria-pressed') !== 'true';
    run.setAttribute('aria-pressed', String(on));
    onRunToggle(on);
    run.blur(); // 초점이 남아 있으면 Space 점프 키가 이 버튼을 누르게 된다
  });
  const jump = el('button', { type: 'button', className: 'hud-round', text: '점프' });
  jump.addEventListener('click', () => {
    onJump();
    jump.blur();
  });
  const greet = el('button', { type: 'button', className: 'hud-round', text: '인사' });
  greet.addEventListener('click', () => {
    onGreet();
    greet.blur();
  });
  // 손에 따뜻한 음료가 있을 때만 보인다(카페에서 받은 뒤)
  const sip = el('button', { type: 'button', className: 'hud-round hud-sip', text: '마시기', hidden: '' });
  sip.addEventListener('click', () => {
    onSip();
    sip.blur();
  });
  const lantern = el('button', { type: 'button', className: 'hud-round', text: '등불', hidden: '' }); // 연못가에서만 보인다
  lantern.addEventListener('click', () => {
    onLantern();
    lantern.blur();
  });
  const actions = el('div', { className: 'hud-actions' }, [lantern, sip, greet, run, jump]);

  const hint = el('p', { className: 'hud-hint', text: '바닥을 눌러도 걸어요 · 방향키(WASD) 걷기 · Shift 뛰기 · Space 점프' });
  const reactionBar = createReactionBar({ onReact });

  return {
    node: el('div', { className: 'hud' }, [top, actions, hint]),
    // 채팅창 위에 겹쳐 놓는 이모지 리액션 바(채팅창과 함께 world-dock에 들어간다)
    reactionBar,
    // 같이 있는 사람 안내(달무리). 빈 글이면 숨긴다(혼자 마을일 때).
    setPeople(text) {
      people.textContent = text;
      people.hidden = !text;
    },
    setLanternVisible(visible) {
      if (lantern.hidden === visible) lantern.hidden = !visible;
    },
    // 손에 든 음료가 있으면 "마시기" 버튼을 보인다
    setDrinkVisible(visible) {
      if (sip.hidden !== !visible) sip.hidden = !visible;
    },
    setStats(text) {
      if (stats) stats.textContent = text;
    },
    // 밖에서 소리 상태를 맞출 때(?debug 확인용)
    setAsmr(on) {
      asmrOn = Boolean(on);
      asmr.setAttribute('aria-pressed', String(asmrOn));
    },
  };
}
