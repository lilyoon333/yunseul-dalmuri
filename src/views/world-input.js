// 마을 화면의 손가락 조작: 한 손가락 끌기 = 둘러보기, 두 손가락 벌리기·모으기 = 확대·축소,
// 짧게 누르기 = 탭(걷기는 단계 6에서 연결), 마우스 휠 = 확대·축소.
import { dragRig, zoomRig, pinchFactor } from '../camera-rig.js';

const TAP_MAX_MOVE = 8; // px
const TAP_MAX_MS = 300;
const WHEEL_STEP = 0.08;

export function attachWorldInput(canvas, { getRig, setRig, onTap }) {
  const pointers = new Map(); // 손가락 번호 → 마지막 위치
  let tap = null;
  let pinchBefore = 0;

  function pinchDistance() {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function onDown(event) {
    try {
      canvas.setPointerCapture(event.pointerId); // 손가락이 화면 밖으로 나가도 끌기가 이어지게
    } catch {
      // 잡을 수 없는 포인터(합성 이벤트 등)여도 조작은 계속된다
    }
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 1) {
      tap = { x: event.clientX, y: event.clientY, at: performance.now(), moved: false };
    } else {
      tap = null; // 손가락이 둘이면 탭이 아니다
      pinchBefore = pinchDistance();
    }
  }

  function onMove(event) {
    const before = pointers.get(event.pointerId);
    if (!before) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 1) {
      setRig(dragRig(getRig(), event.clientX - before.x, event.clientY - before.y));
      if (tap && Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > TAP_MAX_MOVE) tap.moved = true;
    } else if (pointers.size === 2) {
      const now = pinchDistance();
      setRig(zoomRig(getRig(), pinchFactor(pinchBefore, now)));
      pinchBefore = now;
    }
  }

  function onUp(event) {
    const isTap = tap && !tap.moved && pointers.size === 1 && performance.now() - tap.at < TAP_MAX_MS;
    pointers.delete(event.pointerId);
    if (isTap && event.type === 'pointerup') onTap?.({ x: event.clientX, y: event.clientY });
    tap = null;
    if (pointers.size < 2) pinchBefore = 0;
  }

  function onWheel(event) {
    event.preventDefault();
    setRig(zoomRig(getRig(), 1 + Math.sign(event.deltaY) * WHEEL_STEP));
  }

  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });

  return function detach() {
    canvas.removeEventListener('pointerdown', onDown);
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerup', onUp);
    canvas.removeEventListener('pointercancel', onUp);
    canvas.removeEventListener('wheel', onWheel);
  };
}
