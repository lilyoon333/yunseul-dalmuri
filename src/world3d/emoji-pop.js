// 동물 머리 위로 떠올랐다 사라지는 이모지 한 조각(3D 판). 이모지 그림은 한 번만 그려 여러 번 쓴다.
import * as THREE from '../../vendor/three/three.module.js';
import { REACTION_SECONDS } from '../reactions.js';

const SIZE = 1.05;         // 보이는 크기(마을 단위)
const START_HEIGHT = 2.3;  // 동물 발에서 떠오르기 시작하는 높이(이름표 2.25보다 조금 위)
const RISE = 1.0;          // 떠오르는 높이
const FADE_IN = 0.12;      // 나타나는 데 걸리는 비율
const FADE_OUT = 0.35;     // 마지막에 사라지는 비율

const EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Android Emoji", sans-serif';
const textures = new Map();

// 이모지를 그림으로 그린 판. 어두운 밤에도 보이게 뒤에 은은한 빛을 깐다.
function emojiTexture(emoji) {
  const cached = textures.get(emoji);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const glow = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  glow.addColorStop(0, 'rgba(255, 244, 214, 0.42)');
  glow.addColorStop(1, 'rgba(255, 244, 214, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 128, 128);
  ctx.font = `84px ${EMOJI_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(emoji, 64, 70);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  textures.set(emoji, texture);
  return texture;
}

// parent: 동물 그룹. 그룹에 붙으므로 동물을 따라 움직이고, 텐트에 들어가면 같이 사라진다.
export function createEmojiPops(parent, { height = START_HEIGHT, rise = RISE, size = SIZE } = {}) {
  const pops = [];

  function pop(emoji) {
    const texture = emojiTexture(emoji);
    if (!texture) return false;
    const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, fog: false });
    const sprite = new THREE.Sprite(material);
    sprite.position.set((Math.random() - 0.5) * 0.36, height, (Math.random() - 0.5) * 0.18);
    sprite.scale.setScalar(size * 0.55);
    sprite.renderOrder = 12; // 말풍선(11)보다 위에 보이게
    parent.add(sprite);
    pops.push({ sprite, material, age: 0, drift: (Math.random() - 0.5) * 0.4 });
    return true;
  }

  function update(delta, reducedMotion) {
    for (let i = pops.length - 1; i >= 0; i -= 1) {
      const item = pops[i];
      item.age += delta;
      const k = item.age / REACTION_SECONDS;
      if (k >= 1) {
        parent.remove(item.sprite);
        item.material.dispose();
        pops.splice(i, 1);
        continue;
      }
      const eased = 1 - (1 - k) * (1 - k);
      item.sprite.position.y = height + rise * (reducedMotion ? 0.35 : eased);
      item.sprite.position.x += item.drift * delta * 0.12;
      const grow = k < FADE_IN * 2 ? 0.55 + (k / (FADE_IN * 2)) * 0.55 : 1.1 - (k - FADE_IN * 2) * 0.1;
      item.sprite.scale.setScalar(size * Math.max(0.55, grow));
      item.material.opacity = k < FADE_IN ? k / FADE_IN : k > 1 - FADE_OUT ? Math.max(0, (1 - k) / FADE_OUT) : 1;
    }
  }

  function clear() {
    pops.forEach((item) => { parent.remove(item.sprite); item.material.dispose(); });
    pops.length = 0;
  }

  return { pop, update, clear, dispose: clear };
}
