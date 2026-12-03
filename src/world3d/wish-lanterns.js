// 소원 풍등: 적어 둔 짧은 문구를 달린 따뜻한 주황빛 풍등이 밤하늘로 천천히 올라가며 사라진다.
// 내 화면에만 보이고(서버에 남지 않는다), 문구는 등 아래 작은 빛글씨로 함께 떠오른다.
import * as THREE from '../../vendor/three/three.module.js';

const MAX_LANTERNS = 6;
const LIFE = 24;      // 떠 있는 시간(초)
const RISE = 16;      // 사라질 때까지 오르는 높이(멀리 보이되 화면 위로 너무 빨리 벗어나지 않게)
const START = 1.1;
const FADE_IN = 1.6;
const FADE_OUT = 5.5;

const BODY = new THREE.CylinderGeometry(0.24, 0.3, 0.56, 8, 1, true);
const BASE = new THREE.CylinderGeometry(0.29, 0.29, 0.035, 8);
const GLOW = new THREE.SphereGeometry(0.46, 12, 8);

// 풍등 아래에 매달린 작은 빛글씨(적은 소원). 두 줄까지 접어 그린다.
function wishSprite(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.font = '600 46px system-ui, -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255, 232, 186, 0.96)';
  const chars = Array.from(text);
  const lines = chars.length > 12 ? [chars.slice(0, 12).join(''), chars.slice(12).join('')] : [chars.join('')];
  lines.forEach((line, index) => {
    ctx.fillText(line, canvas.width / 2, 80 + (index - (lines.length - 1) / 2) * 54);
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(2.7, 0.84, 1);
  return { sprite, texture, material };
}

export function addWishLanterns(scene) {
  const lanterns = [];
  let now = 0;

  function remove(item) {
    scene.remove(item.group);
    item.body.material.dispose();
    item.base.material.dispose();
    item.halo.material.dispose();
    if (item.wish) {
      scene.remove(item.wish.sprite);
      item.wish.material.dispose();
      item.wish.texture.dispose();
    }
  }

  return {
    // 내 동물 자리(x, z)에서 소원을 담은 풍등이 떠오른다. 많이 띄우면 오래된 것부터 사라진다.
    float(text, x, z) {
      if (lanterns.length >= MAX_LANTERNS) remove(lanterns.shift());
      const body = new THREE.Mesh(BODY, new THREE.MeshBasicMaterial({
        color: 0xffb457, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide,
      }));
      const base = new THREE.Mesh(BASE, new THREE.MeshBasicMaterial({ color: 0xd97a2e, transparent: true, opacity: 0 }));
      base.position.y = -0.3;
      const halo = new THREE.Mesh(GLOW, new THREE.MeshBasicMaterial({
        color: 0xffa94d, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
      }));
      const group = new THREE.Group();
      group.add(body, base, halo);
      group.position.set(x, START, z);
      scene.add(group);
      const wish = text ? wishSprite(text) : null;
      if (wish) scene.add(wish.sprite);
      lanterns.push({ group, born: now, x, z, body, base, halo, wish, phase: Math.random() * Math.PI * 2 });
    },
    count: () => lanterns.length,
    update(seconds, reducedMotion) {
      now = seconds;
      for (let i = lanterns.length - 1; i >= 0; i -= 1) {
        const item = lanterns[i];
        const age = seconds - item.born;
        if (age >= LIFE) {
          remove(item);
          lanterns.splice(i, 1);
          continue;
        }
        const k = age / LIFE;
        const height = START + RISE * k; // 천천히, 꾸준히 올라간다
        const sway = reducedMotion ? 0 : Math.sin(seconds * 0.7 + item.phase) * 0.9;
        const drift = reducedMotion ? 0 : Math.cos(seconds * 0.35 + item.phase) * 0.6;
        item.group.position.set(item.x + sway, height, item.z + drift);
        item.group.rotation.y = reducedMotion ? 0 : seconds * 0.25 + item.phase;
        const opacity = Math.min(1, age / FADE_IN, (LIFE - age) / FADE_OUT);
        item.body.material.opacity = opacity * 0.92;
        item.base.material.opacity = opacity * 0.9;
        item.halo.material.opacity = opacity * (reducedMotion ? 0.22 : 0.2 + Math.sin(seconds * 7 + item.phase) * 0.05);
        if (item.wish) {
          item.wish.sprite.position.set(item.group.position.x, height + 0.95, item.group.position.z);
          item.wish.material.opacity = opacity * 0.92;
          item.wish.sprite.scale.set(2.7 * (1 + k * 0.5), 0.84 * (1 + k * 0.5), 1);
        }
      }
    },
  };
}
