// 달밤 폴라로이드: 지금 3D 마을 화면을 네모 사진으로 담아, 아래에 "윤슬 달무리"와 날짜가 적힌
// 하얀 폴라로이드 틀에 합성하고 PNG로 내려받는다.
const WIDTH = 1080;
const PAD = 48;
const PHOTO = WIDTH - PAD * 2;   // 984
const FOOT = 300;                // 사진 아래 여백(글씨 자리)
const HEIGHT = PAD + PHOTO + FOOT;

const INK = '#2b2a26';
const SOFT_INK = '#8b8577';
const PAPER = '#f8f4ea';

const dateLabel = (date) => {
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())}`;
};

// image: 화면을 담은 data URL 또는 <img>. 가운데를 기준으로 네모로 잘라 넣는다.
export function composePolaroid(image, { caption = '윤슬 달무리', date = new Date() } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // 화면 비율이 달라도 사진칸을 꽉 채우게 가운데를 잘라 담는다
  const sourceWidth = image.naturalWidth ?? image.width;
  const sourceHeight = image.naturalHeight ?? image.height;
  const scale = Math.max(PHOTO / sourceWidth, PHOTO / sourceHeight);
  const drawWidth = sourceWidth * scale;
  const drawHeight = sourceHeight * scale;
  ctx.drawImage(image, PAD + (PHOTO - drawWidth) / 2, PAD + (PHOTO - drawHeight) / 2, drawWidth, drawHeight);

  // 사진 위에 아주 옅은 달빛 결
  const glow = ctx.createLinearGradient(0, PAD, 0, PAD + PHOTO);
  glow.addColorStop(0, 'rgba(255, 226, 170, 0.06)');
  glow.addColorStop(0.5, 'rgba(255, 226, 170, 0)');
  glow.addColorStop(1, 'rgba(11, 20, 48, 0.16)');
  ctx.fillStyle = glow;
  ctx.fillRect(PAD, PAD, PHOTO, PHOTO);

  // 사진 테두리
  ctx.strokeStyle = 'rgba(43, 42, 38, 0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(PAD + 1, PAD + 1, PHOTO - 2, PHOTO - 2);

  // 아래 글씨: 달 이름과 날짜
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = '600 62px system-ui, -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
  ctx.fillText(caption, WIDTH / 2, PAD + PHOTO + 112);
  ctx.fillStyle = SOFT_INK;
  ctx.font = '400 32px system-ui, -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
  ctx.fillText(dateLabel(date), WIDTH / 2, PAD + PHOTO + 168);

  // 작은 달 표시
  ctx.beginPath();
  ctx.fillStyle = 'rgba(217, 184, 114, 0.9)';
  ctx.arc(WIDTH / 2, PAD + PHOTO + 222, 6, 0, Math.PI * 2);
  ctx.fill();

  return canvas;
}

export function downloadPolaroid(canvas, date = new Date()) {
  const pad = (value) => String(value).padStart(2, '0');
  const stamp = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}`;
  const link = document.createElement('a');
  link.download = `yunseul-dalmuri-polaroid-${stamp}.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.append(link);
  link.click();
  link.remove();
}

// 화면을 담은 data URL을 그림으로 읽어 온다.
export function loadImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('사진을 읽지 못했어요'));
    image.src = dataUrl;
  });
}
