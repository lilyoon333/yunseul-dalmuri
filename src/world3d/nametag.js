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

// 말풍선: 밝은 바탕에 어두운 글자. say(text)로 말을 바꾸고 hide()로 숨긴다(인사말·자유 채팅).
// 긴 채팅도 머리 위에 읽히도록 글자 크기를 줄여 여러 줄로 접고, 넘치면 …로 줄인다(전체 글은 채팅창에 있다).
const BUBBLE_W = 512;
const BUBBLE_H = 192;
const BUBBLE_SCALE_W = 3.6;

function wrapLines(ctx, text, maxWidth, maxLines) {
  const lines = [];
  let line = '';
  for (const char of Array.from(text)) {
    const next = line + char;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = char;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  let last = kept[maxLines - 1];
  while (last && ctx.measureText(`${last}…`).width > maxWidth) last = Array.from(last).slice(0, -1).join('');
  kept[maxLines - 1] = `${last}…`;
  return kept;
}

// 글자 크기를 두 단계로 시도해 가장 많이 담기는 배치를 고른다(짧은 글은 큰 글자, 80자까지는 작은 글자).
const LAYOUTS = [
  { px: 34, lineHeight: 42, maxWidth: 436, maxLines: 2, padding: 24 },
  { px: 26, lineHeight: 32, maxWidth: 452, maxLines: 4, padding: 22 },
];

export function createBubble(height) {
  const canvas = document.createElement('canvas');
  canvas.width = BUBBLE_W;
  canvas.height = BUBBLE_H;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, fog: false });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(BUBBLE_SCALE_W, BUBBLE_SCALE_W * (BUBBLE_H / BUBBLE_W), 1);
  sprite.position.y = height;
  sprite.renderOrder = 11;
  sprite.visible = false;

  function say(text) {
    const plain = typeof text === 'string' ? text : '';
    if (!plain) { sprite.visible = false; return; }

    let picked = null;
    for (const layout of LAYOUTS) {
      ctx.font = `700 ${layout.px}px ${FONT}`;
      const lines = wrapLines(ctx, plain, layout.maxWidth, layout.maxLines);
      picked = { ...layout, lines };
      if (lines.join('') === plain) break; // 다 담겼다
    }

    const { px, lineHeight, padding, lines } = picked;
    ctx.clearRect(0, 0, BUBBLE_W, BUBBLE_H);
    ctx.font = `700 ${px}px ${FONT}`;
    const widest = Math.max(...lines.map((line) => ctx.measureText(line).width));
    const boxW = Math.min(BUBBLE_W - 20, widest + padding * 2);
    const boxH = lines.length * lineHeight + padding;
    const tail = 16;
    const top = (BUBBLE_H - (boxH + tail)) / 2;
    const left = (BUBBLE_W - boxW) / 2;

    ctx.fillStyle = 'rgba(255, 250, 238, 0.96)';
    ctx.beginPath();
    ctx.roundRect(left, top, boxW, boxH, 26);
    ctx.fill();
    ctx.beginPath(); // 말풍선 꼬리
    ctx.moveTo(BUBBLE_W / 2 - 14, top + boxH - 6);
    ctx.lineTo(BUBBLE_W / 2, top + boxH + tail);
    ctx.lineTo(BUBBLE_W / 2 + 14, top + boxH - 6);
    ctx.fill();

    ctx.fillStyle = '#3a2a22';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((line, index) => ctx.fillText(line, BUBBLE_W / 2, top + padding / 2 + lineHeight * (index + 0.5)));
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
