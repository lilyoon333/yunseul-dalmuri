// 미니 카페 알바생의 인사말과 인사하는 때(화면과 무관).
export const CAFE_LINES = [
  '어서 오세요!',
  '따뜻한 차 한 잔 어때요?',
  '오늘도 수고했어요',
  '천천히 쉬다 가세요',
  '커피 향 좋죠?',
  '잠깐 앉았다 가세요',
];

export const GREET_DISTANCE = 4.5; // 이만큼 가까이 오면 인사한다(칸)
export const GREET_COOLDOWN = 25;  // 인사한 뒤 이 시간(초)이 지나야 또 인사한다

// 처음 만났을 때는 늘 "어서 오세요!", 그다음부터는 골고루 다른 말
export function pickLine(random, isFirst) {
  if (isFirst) return CAFE_LINES[0];
  return CAFE_LINES[Math.min(CAFE_LINES.length - 1, Math.floor(random() * CAFE_LINES.length))];
}

// distance: 나와 알바생 사이 거리, secondsSinceLast: 마지막으로 인사한 뒤 흐른 시간(한 번도 안 했으면 Infinity)
export function shouldGreet(distance, secondsSinceLast) {
  return distance <= GREET_DISTANCE && secondsSinceLast >= GREET_COOLDOWN;
}
