// EN_0100 입구: "마을로 들어가기"와 내 동물, 그리고 새로 생긴 기능 안내 배지.
import { el } from '../dom.js';
import { findAnimal } from '../animals.js';

function myAnimalRow(animalId, nickname, onChangeAnimal) {
  const animal = findAnimal(animalId);
  if (!animal) return null;
  const change = el('button', { type: 'button', className: 'quiet', text: '바꾸기' });
  change.addEventListener('click', onChangeAnimal);
  return el('div', { className: 'me-row' }, [
    el('img', { className: 'me-avatar', src: animal.image, alt: '', draggable: 'false' }),
    el('span', { className: 'me-name', text: nickname ? `${nickname} · ${animal.name}` : `내 동물: ${animal.name}` }),
    change,
  ]);
}

// 이 마을을 만든 사람이 남긴 짧은 쪽지(문구는 정해진 그대로 쓴다).
const LETTER = '일상 속에서 지치고 힘들 때, 잠깐이라도 들러서 편히 쉬다 갔으면 해서 만들었어요. 오늘 하루도 고생 많았어요 🌙';
const LETTER_SIGN = '— 만든 사람, 서윤';

// 이번에 새로 생긴 아홉 가지(입구 배지를 누르면 보인다). 앞의 여덟은 사용자가 고른 목록과 같다.
const NEW_FEATURES = [
  { emoji: '🎧', name: '밤 ASMR', note: '모닥불 타닥타닥, 밤바람과 귀뚜라미 소리' },
  { emoji: '📸', name: '달밤 폴라로이드', note: '지금 마을 화면을 사진으로 저장' },
  { emoji: '🏮', name: '소원 풍등', note: '적은 소원이 밤하늘로 천천히' },
  { emoji: '🪑', name: '통나무·그네에 앉기', note: '모닥불 통나무와 달빛 그네에 앉아 쉬기' },
  { emoji: '💌', name: '달빛 우체통', note: '지친 하루에 위로 한 마디' },
  { emoji: '⛵', name: '호수 종이배', note: '윤슬 호수에 종이배를 띄우기' },
  { emoji: '✨', name: '반딧불이', note: '가까이 가면 반딧불이가 감싸요' },
  { emoji: '🎇', name: '스파클라', note: '손에 쥐고 타닥타닥 불꽃놀이' },
  { emoji: '💐', name: '꽃다발', note: '하늘색·버터색 꽃다발을 들고 마을 산책' },
];

// 눌러야 열리는 작은 팝업: 입구 디자인을 해치지 않게 반투명 달밤 패널로 띄운다.
function renderNewFeatures({ onClose }) {
  const close = el('button', { type: 'button', className: 'primary', text: '닫기' });
  close.addEventListener('click', onClose);
  return el('section', { className: 'panel update-panel', 'aria-label': '새로운 기능' }, [
    el('h2', { className: 'sheet-title', tabindex: '-1', 'data-autofocus': '', text: '🌙 새로 생긴 것들' }),
    el('p', { className: 'lead', text: '달밤 마을에 작은 낭만을 아홉 가지 더했어요.' }),
    el('ul', { className: 'update-list' }, NEW_FEATURES.map((feature) => el('li', { className: 'update-row' }, [
      el('span', { className: 'update-emoji', 'aria-hidden': 'true', text: feature.emoji }),
      el('span', { className: 'update-body' }, [
        el('span', { className: 'update-name', text: feature.name }),
        el('span', { className: 'update-note', text: feature.note }),
      ]),
    ]))),
    el('p', { className: 'lead', text: '마을 안이라면 오른쪽 위 🪄 놀이 버튼에서 바로 써 볼 수 있어요.' }),
    close,
  ]);
}

export function renderHome({ animalId, nickname, onEnter, onChangeAnimal }) {
  const enter = el('button', { type: 'button', className: 'primary', text: '마을로 들어가기' });
  enter.addEventListener('click', onEnter);
  const me = myAnimalRow(animalId, nickname, onChangeAnimal);

  const badge = el('button', {
    type: 'button', className: 'new-badge', text: '✨ 새로운 기능 9가지',
    'aria-haspopup': 'dialog', 'aria-expanded': 'false',
  });
  const node = el('section', { className: 'view' }, [
    el('h1', { className: 'brand', tabindex: '-1', 'data-autofocus': '', text: '잠깐, 온전한 내 시간' }),
    el('p', { className: 'lead', text: '달밤 마을에서 숨 한 번 고르고 가요.' }),
    el('p', { className: 'home-letter' }, [
      el('span', { className: 'home-letter-body', text: LETTER }),
      el('span', { className: 'home-letter-sign', text: LETTER_SIGN }),
    ]),
    el('div', { className: 'new-badge-row' }, [badge]),
    enter,
    ...(me ? [me] : []),
  ]);

  let panel = null;
  function close() {
    panel?.remove();
    panel = null;
    badge.setAttribute('aria-expanded', 'false');
    document.removeEventListener('keydown', onKey);
    badge.focus({ preventScroll: true });
  }
  function onKey(event) {
    if (event.key === 'Escape') close();
  }
  function open() {
    if (panel) return;
    panel = renderNewFeatures({ onClose: close });
    node.append(panel);
    badge.setAttribute('aria-expanded', 'true');
    document.addEventListener('keydown', onKey);
    panel.querySelector('[data-autofocus]')?.focus({ preventScroll: true });
  }
  badge.addEventListener('click', open);

  return node;
}
