// 카페의 따뜻한 음료 목록(화면과 무관). 손에 든 음료는 같은 방 사람에게 번호(1부터, 0은 없음)로만 알린다.
export const DRINKS = [
  { id: 'cocoa', name: '따뜻한 코코아', emoji: '🍫', note: '진하고 달콤하게', color: 0x74432a, line: '따뜻한 코코아예요' },
  { id: 'citron', name: '유자차', emoji: '🍋', note: '상큼하고 노랗게', color: 0xe0a72e, line: '유자차예요' },
  { id: 'chamomile', name: '캐모마일 티', emoji: '🌼', note: '포근하고 은은하게', color: 0xe8d99a, line: '캐모마일 티예요' },
];

export const drinkById = (id) => DRINKS.find((item) => item.id === id) ?? null;

export const drinkAt = (index) => (Number.isInteger(index) && index >= 0 && index < DRINKS.length ? DRINKS[index] : null);

// 같은 방에 보낼 번호: 1부터 시작하고 0은 "들고 있지 않음". 목록에 없는 값이면 0.
export const drinkCode = (id) => {
  const index = DRINKS.findIndex((item) => item.id === id);
  return index < 0 ? 0 : index + 1;
};

export const drinkFromCode = (code) => (Number.isInteger(code) && code >= 1 ? drinkAt(code - 1) : null);
