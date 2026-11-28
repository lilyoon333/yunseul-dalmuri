// 화면 전환. 화면 조각은 views/에, 계산은 src/의 작은 파일에 있다.
import { createAnimalStore } from './animal-store.js';
import { createNicknameStore } from './nickname-store.js';
import { renderAnimalPick } from './views/animal-pick.js';
import { renderHome } from './views/home.js';
import { renderWorldView } from './views/world-view.js';

const app = document.getElementById('app');
const animalStore = createAnimalStore();
const nicknameStore = createNicknameStore();

function show(view) {
  app.replaceChildren(view);
  // 화면이 바뀌면 제목으로 초점을 옮겨 화면 읽기 도구가 새 화면을 읽게 한다.
  view.querySelector('[data-autofocus]')?.focus({ preventScroll: true });
}

// 동물과 닉네임을 정한 뒤 next로 간다. 저장이 막힌 폰에서도 이번 방문에는 정한 값을 쓴다.
function goAnimalPick(next) {
  show(renderAnimalPick({
    current: animalStore.load(),
    currentNickname: nicknameStore.load(),
    onPick: (animalId, nickname) => {
      animalStore.save(animalId);
      nicknameStore.save(nickname);
      next();
    },
  }));
}

function goHome() {
  show(renderHome({
    animalId: animalStore.load(),
    nickname: nicknameStore.load(),
    onEnter: goWorld,
    onChangeAnimal: () => goAnimalPick(goHome),
  }));
}

function goWorld() {
  show(renderWorldView({ animalId: animalStore.load(), nickname: nicknameStore.load(), onExit: goHome }));
}

// 이 폰에서 처음이면 동물·닉네임 고르기가 먼저 나온다.
if (animalStore.load()) {
  goHome();
} else {
  goAnimalPick(goHome);
}
