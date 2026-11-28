// EN_0100 입구: "마을로 들어가기"와 내 동물.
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

export function renderHome({ animalId, nickname, onEnter, onChangeAnimal }) {
  const enter = el('button', { type: 'button', className: 'primary', text: '마을로 들어가기' });
  enter.addEventListener('click', onEnter);
  const me = myAnimalRow(animalId, nickname, onChangeAnimal);
  return el('section', { className: 'view' }, [
    el('h1', { className: 'brand', tabindex: '-1', 'data-autofocus': '', text: '잠깐, 온전한 내 시간' }),
    el('p', { className: 'lead', text: '달밤 마을에서 숨 한 번 고르고 가요.' }),
    enter,
    ...(me ? [me] : []),
  ]);
}
