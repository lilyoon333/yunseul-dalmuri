// 동물 모양을 만드는 공용 부품(직접 만든 단순한 둥근 도형). 산사·동물의 숲 등 기존 작품의 모양을 따라 하지 않는다.
// 앞은 +z, 키는 1.6쯤. 한 부품은 { geometry, color, position, scale, rotation }이다.
import * as THREE from '../../vendor/three/three.module.js';

const sphere = new THREE.SphereGeometry(1, 14, 10);
const cone = new THREE.ConeGeometry(1, 1, 10);

export const INK = 0x2a2233;
export const PINK = 0xf6a5a5;
export const WHITE = 0xffffff;

export const ball = (color, position, scale, rotation) => ({ geometry: sphere, color, position, scale, rotation });
export const spike = (color, position, scale, rotation) => ({ geometry: cone, color, position, scale, rotation });
export const mirror = (make) => [-1, 1].map((side) => make(side));

// 몸통·배·머리·눈·볼은 모든 동물이 같은 틀을 쓰고, 색과 크기만 다르다.
// eyes: false면 눈을 그리지 않는다(개구리·부엉이처럼 눈을 따로 만드는 동물).
// eyeX·eyeSize·cheekX·cheekSize: 얼굴이 좁은 변형(예: 알바생 토끼)에서 눈·볼을 얼굴 폭에 맞춰 모을 때 쓴다.
export function frame({ body, belly, head = body, bodyScale = [0.5, 0.5, 0.46], bodyY = 0.62, headY = 1.2, headScale = [0.47, 0.42, 0.43], eyeY = 1.24, eyes = true, eyeX = 0.17, eyeSize = 0.08, eyeGlint = 0.028, cheekX = 0.28, cheekSize = [0.08, 0.05, 0.04] }) {
  // 머리 앞면의 z(앞뒤 위치). 머리 크기가 바뀌어도 눈과 볼이 머리 안에 묻히지 않고 표면에 얹히게 계산한다.
  const surfaceZ = (x, y) => 0.06 + headScale[2] * Math.sqrt(Math.max(0, 1 - (x / headScale[0]) ** 2 - ((y - headY) / headScale[1]) ** 2));
  const eyeZ = surfaceZ(eyeX, eyeY) - 0.02;
  const cheekZ = surfaceZ(cheekX, headY - 0.1) - 0.04;
  const glint = eyeSize * 0.25; // 눈 안쪽 위의 작은 흰 점
  const eyeParts = [
    ball(INK, [-eyeX, eyeY, eyeZ], eyeSize), ball(INK, [eyeX, eyeY, eyeZ], eyeSize),
    ball(WHITE, [-eyeX + glint, eyeY + 0.035, eyeZ + eyeSize * 0.75], eyeGlint), ball(WHITE, [eyeX + glint, eyeY + 0.035, eyeZ + eyeSize * 0.75], eyeGlint),
  ];
  return [
    ball(body, [0, bodyY, 0], bodyScale),
    // 배는 몸통 앞으로 살짝 튀어나오게 놓아야 보인다(몸통 안에 묻히면 아래쪽 조각만 보인다)
    ball(belly, [0, bodyY + 0.01, bodyScale[2] * 0.52], [bodyScale[0] * 0.66, bodyScale[1] * 0.74, bodyScale[2] * 0.55]),
    ball(head, [0, headY, 0.06], headScale),
    ...(eyes ? eyeParts : []),
    ball(PINK, [-cheekX, headY - 0.1, cheekZ], cheekSize), ball(PINK, [cheekX, headY - 0.1, cheekZ], cheekSize),
  ];
}
