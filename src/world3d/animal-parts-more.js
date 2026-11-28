// 새 동물 8종(포메라니안 3색, 판다, 햄스터, 양, 개구리, 부엉이)의 모양. 직접 만든 단순한 둥근 도형 조합이다.
import * as THREE from '../../vendor/three/three.module.js';
import { INK, PINK, WHITE, ball, spike, mirror, frame } from './animal-kit.js';

const box = (color, position, size, rotation = [0, 0, 0]) => ({ geometry: new THREE.BoxGeometry(...size), color, position, scale: 1, rotation });

// 포메라니안: 복슬복슬한 목 털(갈기), 작고 뾰족한 귀, 등 위로 말려 올라간 복슬 꼬리. 색만 다르게 세 가지를 만든다.
function pomeranian({ fur, chest, muzzle, innerEar, feet }) {
  // 목 털은 얼굴 앞(+z)을 비우고 옆과 뒤에만 둔다(앞까지 두르면 주둥이와 턱을 덮는다)
  const ruff = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2)
    .filter((angle) => Math.sin(angle) < 0.45)
    .map((angle) => ball(fur, [Math.cos(angle) * 0.4, 0.97, 0.06 + Math.sin(angle) * 0.3], 0.2));
  return {
    feet,
    parts: [
      ...frame({ body: fur, belly: chest, headScale: [0.5, 0.45, 0.46] }),
      ...ruff,
      ball(chest, [0, 0.82, 0.4], [0.3, 0.22, 0.18]),
      ...mirror((s) => spike(fur, [s * 0.27, 1.58, 0], [0.16, 0.27, 0.13], [0, 0, -s * 0.2])),
      ...mirror((s) => spike(innerEar, [s * 0.27, 1.55, 0.05], [0.09, 0.16, 0.07], [0, 0, -s * 0.2])),
      ...mirror((s) => ball(fur, [s * 0.39, 1.12, 0.12], [0.14, 0.15, 0.13])), // 볼 털: 입 앞을 가리지 않게 얼굴 옆에 둔다
      ball(muzzle, [0, 1.1, 0.45], [0.16, 0.12, 0.1]),
      ball(INK, [0, 1.15, 0.53], [0.06, 0.045, 0.04]),
      ball(fur, [0, 0.64, -0.5], 0.2), ball(fur, [0, 0.86, -0.55], 0.22), ball(fur, [0, 1.06, -0.45], 0.19),
    ],
  };
}

export const MORE_ANIMALS = {
  'pomeranian-white': () => pomeranian({ fur: 0xfffbf1, chest: 0xffffff, muzzle: 0xffeed9, innerEar: 0xffc7d3, feet: 0xfff3e0 }),
  'pomeranian-chestnut': () => pomeranian({ fur: 0x8a4b2a, chest: 0xe9c9a0, muzzle: 0xe9c9a0, innerEar: 0xd88a7a, feet: 0x6f3b20 }),
  'pomeranian-sugar': () => pomeranian({ fur: 0xd8993f, chest: 0xf6d9a8, muzzle: 0xf6d9a8, innerEar: 0xf0a08a, feet: 0xf0c987 }),

  panda: () => ({
    feet: 0x2a2a30,
    parts: [
      ...frame({ body: 0xf8f8f8, belly: WHITE, headScale: [0.5, 0.45, 0.45] }),
      ...mirror((s) => ball(0x2a2a30, [s * 0.32, 1.55, 0], 0.14)),
      ...mirror((s) => ball(0x3b3b45, [s * 0.18, 1.24, 0.34], [0.13, 0.16, 0.08], [0, 0, -s * 0.35])), // 눈 둘레 검은 무늬
      ...mirror((s) => ball(0x2a2a30, [s * 0.5, 0.72, 0.08], [0.12, 0.24, 0.15], [0, 0, s * 0.2])),    // 검은 팔
      ball(INK, [0, 1.14, 0.5], [0.07, 0.05, 0.04]),
    ],
  }),

  hamster: () => ({
    feet: 0xf6c0b0,
    parts: [
      ...frame({ body: 0xe8b87a, belly: 0xfff1da, bodyScale: [0.52, 0.5, 0.5], headScale: [0.52, 0.45, 0.47] }),
      ...mirror((s) => ball(0xe39a6a, [s * 0.32, 1.52, 0], 0.11)),
      ...mirror((s) => ball(0xf6b1a8, [s * 0.32, 1.52, 0.06], [0.06, 0.07, 0.04])),
      ...mirror((s) => ball(0xf2c593, [s * 0.32, 1.08, 0.25], 0.18)), // 볼에 도토리를 넣은 듯 빵빵한 볼
      ball(0xf08fa0, [0, 1.14, 0.5], [0.05, 0.04, 0.03]),
    ],
  }),

  sheep: () => ({
    feet: 0x4a4048,
    parts: [
      ...frame({ body: 0xfffdf6, belly: 0xffffff, head: 0x6b6272, bodyScale: [0.58, 0.55, 0.52], headScale: [0.4, 0.4, 0.38], headY: 1.15, eyeY: 1.2 }),
      // 몽글몽글한 양털: 몸통 둘레와 머리 위
      ...[[-0.45, 0.85, 0.05], [0.45, 0.85, 0.05], [-0.3, 0.45, -0.25], [0.3, 0.45, -0.25], [0, 0.95, -0.3], [-0.4, 0.55, 0.25], [0.4, 0.55, 0.25]]
        .map((position) => ball(0xfffdf6, position, 0.3)),
      ball(0xfffdf6, [0, 1.5, 0.05], 0.22), ball(0xfffdf6, [-0.17, 1.44, 0.06], 0.16), ball(0xfffdf6, [0.17, 1.44, 0.06], 0.16),
      ...mirror((s) => ball(0x6b6272, [s * 0.42, 1.15, 0.02], [0.16, 0.08, 0.1], [0, 0, s * 0.3])), // 귀
    ],
  }),

  frog: () => ({
    feet: 0x5aa84a,
    parts: [
      ...frame({ body: 0x6fbf5a, belly: 0xe6f3b8, headScale: [0.55, 0.36, 0.42], headY: 1.15, eyes: false }),
      // 머리 위로 볼록 튀어나온 큰 눈
      ...mirror((s) => ball(0x6fbf5a, [s * 0.22, 1.46, 0.14], 0.17)),
      ...mirror((s) => ball(WHITE, [s * 0.22, 1.5, 0.27], 0.125)),
      ...mirror((s) => ball(INK, [s * 0.22, 1.51, 0.37], 0.07)),
      box(0x3a6a30, [0, 1.05, 0.44], [0.46, 0.03, 0.03]), // 넓게 웃는 입
      ...mirror((s) => ball(0x3a6a30, [s * 0.05, 1.13, 0.5], 0.025)), // 콧구멍
    ],
  }),

  owl: () => ({
    feet: 0xf0a040,
    parts: [
      ...frame({ body: 0x8a6a4a, belly: 0xf0dcb4, headScale: [0.5, 0.45, 0.45], bodyScale: [0.52, 0.58, 0.46], bodyY: 0.66, eyes: false }),
      ...mirror((s) => spike(0x6f5238, [s * 0.28, 1.6, 0], [0.12, 0.22, 0.12], [0, 0, -s * 0.25])), // 귀깃
      ...mirror((s) => ball(0xf6ead0, [s * 0.2, 1.24, 0.38], [0.2, 0.2, 0.08])),                      // 큰 둥근 눈
      ...mirror((s) => ball(INK, [s * 0.2, 1.24, 0.44], 0.1)),
      ...mirror((s) => ball(WHITE, [s * 0.2 - 0.03, 1.28, 0.5], 0.03)),
      spike(0xf0a040, [0, 1.1, 0.5], [0.07, 0.11, 0.07], [Math.PI / 2, 0, 0]),                         // 부리
      ...mirror((s) => ball(0x6f5238, [s * 0.5, 0.7, 0], [0.1, 0.32, 0.24], [0, 0, s * 0.2])),         // 날개
      ...[[-0.1, 0.8], [0.1, 0.8], [0, 0.64], [-0.12, 0.54], [0.12, 0.54]].map(([x, y]) => ball(0xcfae7c, [x, y, 0.28], [0.06, 0.03, 0.02])), // 배 깃털 무늬
      ...[PINK].map((color) => ball(color, [-0.3, 1.1, 0.33], [0.08, 0.05, 0.04])),
      ball(PINK, [0.3, 1.1, 0.33], [0.08, 0.05, 0.04]),
    ],
  }),
};
