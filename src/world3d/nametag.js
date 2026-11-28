// 동물 머리 위 이름표(닉네임). 글자를 그림으로 그려 항상 카메라를 향하는 판(Sprite)에 붙인다.
import * as THREE from '../../vendor/three/three.module.js';

const WIDTH = 320;
const HEIGHT = 80;
const FONT = '"Noto Sans KR", "Malgun Gothic", "Apple SD Gothic Neo", system-ui, sans-serif';

function drawTag(text) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  ctx.font = `700 34px ${FONT}`;
  const pillWidth = Math.min(WIDTH - 8, ctx.measureText(text).width + 44);
  const left = (WIDTH - pillWidth) / 2;
  ctx.fillStyle = 'rgba(11, 20, 48, 0.78)';
  ctx.strokeStyle = 'rgba(243, 213, 143, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(left, 12, pillWidth, HEIGHT - 24, 20);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f3efe6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, WIDTH / 2, HEIGHT / 2 + 1);
  return canvas;
}

// 말풍선: 밝은 바탕에 어두운 글자. say(text)로 말을 바꾸고 hide()로 숨긴다(알바생의 인사).
export function createBubble(height) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, fog: false });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(3.6, 0.9, 1);
  sprite.position.y = height;
  sprite.renderOrder = 11;
  sprite.visible = false;

  function say(text) {
    ctx.clearRect(0, 0, 512, 128);
    ctx.font = `700 40px ${FONT}`;
    const width = Math.min(500, ctx.measureText(text).width + 64);
    const left = (512 - width) / 2;
    ctx.fillStyle = 'rgba(255, 250, 238, 0.96)';
    ctx.beginPath();
    ctx.roundRect(left, 10, width, 84, 28);
    ctx.fill();
    ctx.beginPath(); // 말풍선 꼬리
    ctx.moveTo(256 - 14, 92);
    ctx.lineTo(256, 120);
    ctx.lineTo(256 + 14, 92);
    ctx.fill();
    ctx.fillStyle = '#3a2a22';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 53);
    texture.needsUpdate = true;
    sprite.visible = true;
  }

  return { sprite, say, hide: () => { sprite.visible = false; }, dispose: () => { texture.dispose(); material.dispose(); } };
}

// height: 동물 발에서 이름표 가운데까지의 높이
export function createNameTag(text, height = 2.25) {
  const texture = new THREE.CanvasTexture(drawTag(text));
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, fog: false });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(2.4, 0.6, 1);
  sprite.position.y = height;
  sprite.renderOrder = 10;
  return { sprite, dispose: () => { texture.dispose(); material.dispose(); } };
}
