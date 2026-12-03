// 처음 6종의 모양. 나머지 8종은 animal-parts-more.js에 있다.
// 각 종은 { parts: 몸 도형들, feet: 발 색 } 을 돌려준다.
import * as THREE from '../../vendor/three/three.module.js';
import { INK, PINK, WHITE, ball, spike, mirror, frame } from './animal-kit.js';
import { MORE_ANIMALS } from './animal-parts-more.js';

const ANIMALS = {
  ...MORE_ANIMALS,
  cat: () => ({
    feet: 0xfbe3c4,
    parts: [
      ...frame({ body: 0xf0a860, belly: 0xfbe3c4 }),
      ...mirror((s) => spike(0xf0a860, [s * 0.24, 1.6, 0.02], [0.14, 0.24, 0.14], [0, 0, -s * 0.25])),
      ...mirror((s) => spike(0xf4a6a6, [s * 0.24, 1.58, 0.07], [0.08, 0.14, 0.06], [0, 0, -s * 0.25])),
      ball(0xe9788a, [0, 1.15, 0.45], 0.04),
      ball(0xf0a860, [0.1, 0.45, -0.48], 0.1), ball(0xf0a860, [0.2, 0.6, -0.55], 0.09), ball(0xf0a860, [0.27, 0.77, -0.56], 0.08),
      ...[-0.08, 0, 0.08].map((x) => ({ geometry: new THREE.BoxGeometry(0.03, 0.12, 0.02), color: 0xc97d36, position: [x, 1.52, 0.3], scale: 1 })),
    ],
  }),
  rabbit: (options = {}) => {
    // 알바생처럼 아담한 인형 비율로 세울 때는 slim: 머리·몸통 폭을 줄이고 눈·볼을 얼굴 안쪽으로 모은다.
    const slim = options.slim === true;
    const headScale = slim ? [0.375, 0.428, 0.373] : [0.47, 0.42, 0.43];
    const bodyScale = slim ? [0.36, 0.5, 0.34] : [0.5, 0.5, 0.46];
    const earX = slim ? 0.122 : 0.15;
    const earY = slim ? 1.75 : 1.78;
    const ear = slim ? [0.098, 0.39, 0.068] : [0.1, 0.4, 0.07];
    const innerEar = slim ? [0.044, 0.285, 0.037] : [0.055, 0.3, 0.04];
    return {
      feet: 0xffffff,
      parts: [
        ...frame({
          body: 0xf4efe9, belly: WHITE, bodyScale, headScale,
          eyeX: slim ? 0.12 : 0.17, eyeSize: slim ? 0.058 : 0.08, eyeGlint: slim ? 0.02 : 0.028, cheekX: slim ? 0.198 : 0.28,
          cheekSize: slim ? [0.055, 0.036, 0.03] : [0.08, 0.05, 0.04],
        }),
        ...mirror((s) => ball(0xf4efe9, [s * earX, earY, 0], ear, [0, 0, -s * 0.12])),
        ...mirror((s) => ball(0xf6b3c0, [s * earX, earY, 0.04], innerEar, [0, 0, -s * 0.12])),
        ball(0xe9788a, [0, 1.15, slim ? 0.42 : 0.45], slim ? 0.033 : 0.04),
        ball(WHITE, [0, slim ? 0.5 : 0.52, slim ? -0.36 : -0.5], slim ? 0.12 : 0.14),
      ],
    };
  },
  bear: () => ({
    feet: 0x8a5c3c,
    parts: [
      ...frame({ body: 0xa8744f, belly: 0xc9966b }),
      ...mirror((s) => ball(0xa8744f, [s * 0.3, 1.55, 0], 0.14)),
      ...mirror((s) => ball(0x7d4f33, [s * 0.3, 1.55, 0.09], 0.08)),
      ball(0xe8cfae, [0, 1.1, 0.4], [0.2, 0.16, 0.14]),
      ball(0x3a2a25, [0, 1.15, 0.52], [0.07, 0.05, 0.04]),
    ],
  }),
  fox: () => ({
    feet: 0x5a3320,
    parts: [
      ...frame({ body: 0xe8843c, belly: 0xfff3e6 }),
      ...mirror((s) => spike(0xe8843c, [s * 0.25, 1.64, 0], [0.15, 0.32, 0.12], [0, 0, -s * 0.18])),
      ...mirror((s) => spike(0x5a3320, [s * 0.26, 1.7, 0.03], [0.09, 0.16, 0.07], [0, 0, -s * 0.18])),
      ...mirror((s) => ball(0xfff3e6, [s * 0.2, 1.08, 0.3], [0.2, 0.15, 0.18])),
      ball(INK, [0, 1.15, 0.5], [0.06, 0.05, 0.04]),
      ball(0xe8843c, [0, 0.52, -0.62], [0.17, 0.17, 0.42]), ball(0xfff3e6, [0, 0.54, -0.98], 0.13),
    ],
  }),
  duck: () => ({
    feet: 0xf39a2b,
    parts: [
      ...frame({ body: 0xf8d548, belly: 0xfbe68a }),
      ball(0xf39a2b, [0, 1.12, 0.5], [0.17, 0.07, 0.14]),
      spike(0xf8d548, [0, 1.62, 0.08], [0.05, 0.14, 0.05]),
      ...mirror((s) => ball(0xe8bd2c, [s * 0.52, 0.62, -0.02], [0.1, 0.28, 0.3], [0, 0, s * 0.18])),
    ],
  }),
  penguin: () => ({
    feet: 0xf39a2b,
    parts: [
      ball(0x40507f, [0, 0.72, 0], [0.5, 0.62, 0.44]),
      ball(0xf3efe6, [0, 0.7, 0.18], [0.34, 0.46, 0.28]),
      ball(0x40507f, [0, 1.4, 0.04], [0.42, 0.38, 0.4]),
      ball(0xf3efe6, [0, 1.36, 0.2], [0.28, 0.22, 0.18]),
      ball(INK, [-0.14, 1.4, 0.4], 0.055), ball(INK, [0.14, 1.4, 0.4], 0.055),
      ball(WHITE, [-0.12, 1.43, 0.44], 0.02), ball(WHITE, [0.16, 1.43, 0.44], 0.02),
      spike(0xf39a2b, [0, 1.3, 0.5], [0.09, 0.16, 0.09], [Math.PI / 2, 0, 0]),
      ball(PINK, [-0.24, 1.3, 0.34], [0.07, 0.05, 0.04]), ball(PINK, [0.24, 1.3, 0.34], [0.07, 0.05, 0.04]),
      ...mirror((s) => ball(0x334170, [s * 0.5, 0.74, 0], [0.09, 0.34, 0.22], [0, 0, s * 0.2])),
    ],
  }),
};

export function animalBlueprint(animalId, options) {
  const make = ANIMALS[animalId];
  return make ? make(options) : null;
}
