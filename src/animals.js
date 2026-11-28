// 동물 14종. 그림은 모두 직접 만든 단순 그림(art/animals/)이고 기존 작품의 캐릭터는 쓰지 않는다.
// short: 자동 닉네임에 붙이는 짧은 이름(포메라니안은 색이 달라도 "포메").
export const ANIMALS = [
  { id: 'cat', name: '고양이', short: '고양이', image: 'art/animals/cat.svg' },
  { id: 'rabbit', name: '토끼', short: '토끼', image: 'art/animals/rabbit.svg' },
  { id: 'bear', name: '곰', short: '곰', image: 'art/animals/bear.svg' },
  { id: 'fox', name: '여우', short: '여우', image: 'art/animals/fox.svg' },
  { id: 'duck', name: '오리', short: '오리', image: 'art/animals/duck.svg' },
  { id: 'penguin', name: '펭귄', short: '펭귄', image: 'art/animals/penguin.svg' },
  { id: 'pomeranian-white', name: '흰 포메', short: '포메', image: 'art/animals/pomeranian-white.svg' },
  { id: 'pomeranian-chestnut', name: '밤색 포메', short: '포메', image: 'art/animals/pomeranian-chestnut.svg' },
  { id: 'pomeranian-sugar', name: '황설탕 포메', short: '포메', image: 'art/animals/pomeranian-sugar.svg' },
  { id: 'panda', name: '판다', short: '판다', image: 'art/animals/panda.svg' },
  { id: 'hamster', name: '햄스터', short: '햄스터', image: 'art/animals/hamster.svg' },
  { id: 'sheep', name: '양', short: '양', image: 'art/animals/sheep.svg' },
  { id: 'frog', name: '개구리', short: '개구리', image: 'art/animals/frog.svg' },
  { id: 'owl', name: '부엉이', short: '부엉이', image: 'art/animals/owl.svg' },
];

export function isAnimalId(value) {
  return typeof value === 'string' && ANIMALS.some((animal) => animal.id === value);
}

export function findAnimal(id) {
  return ANIMALS.find((animal) => animal.id === id) ?? null;
}
