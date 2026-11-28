// EN_0120 동물·닉네임 고르기: 처음 열 때 한 번 정하고, 입구에서 바꿀 수 있다(spec R14, R27).
import { el } from '../dom.js';
import { ANIMALS, findAnimal } from '../animals.js';
import { MAX_NICKNAME, cleanNickname, randomNickname } from '../nickname.js';

function animalCard(animal, onSelect) {
  const card = el('button', { type: 'button', className: 'animal-card', 'aria-pressed': 'false' }, [
    el('img', { src: animal.image, alt: '', draggable: 'false' }),
    el('span', { text: animal.name }),
  ]);
  card.addEventListener('click', () => onSelect(animal.id));
  return card;
}

// onPick(animalId, nickname): 닉네임을 비워 두면 자동 이름(예: 포근한 고양이)을 붙인다.
export function renderAnimalPick({ current, currentNickname, onPick }) {
  let selected = current;
  let autoName = ''; // 우리가 채워 준 이름. 사용자가 고치지 않았을 때만 동물을 바꾸면 새 자동 이름으로 바꿔 준다.

  const input = el('input', {
    id: 'nickname', className: 'nick-input', type: 'text', maxlength: String(MAX_NICKNAME),
    autocomplete: 'off', placeholder: '닉네임(비우면 자동)',
  });
  input.value = currentNickname ?? '';
  const shuffle = el('button', { type: 'button', className: 'quiet', text: '다른 이름 추천' });
  const confirm = el('button', { type: 'button', className: 'primary', text: '정했어요' });
  const cards = ANIMALS.map((animal) => ({ id: animal.id, node: animalCard(animal, select) }));

  function suggestName() {
    const animal = findAnimal(selected);
    if (!animal) return;
    autoName = randomNickname(animal.short);
    input.value = autoName;
  }

  function paint() {
    cards.forEach(({ id, node }) => node.setAttribute('aria-pressed', String(id === selected)));
    confirm.disabled = !selected;
    shuffle.disabled = !selected;
  }

  function select(id) {
    selected = id;
    if (input.value === '' || input.value === autoName) suggestName();
    paint();
  }

  shuffle.addEventListener('click', suggestName);
  confirm.addEventListener('click', () => {
    if (!selected) return;
    const animal = findAnimal(selected);
    onPick(selected, cleanNickname(input.value) || randomNickname(animal.short));
  });
  if (selected && input.value === '') suggestName();
  paint();

  return el('section', { className: 'view' }, [
    el('h1', { className: 'brand', tabindex: '-1', 'data-autofocus': '', text: '오늘 함께할 동물을 골라 주세요' }),
    el('div', { className: 'animal-grid', role: 'group', 'aria-label': '동물' }, cards.map((card) => card.node)),
    el('div', { className: 'nick' }, [
      el('label', { for: 'nickname', className: 'nick-label', text: `닉네임 (최대 ${MAX_NICKNAME}글자 · 내 폰에만 저장돼요)` }),
      el('div', { className: 'nick-row' }, [input, shuffle]),
    ]),
    confirm,
  ]);
}
