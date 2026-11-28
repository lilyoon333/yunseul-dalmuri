// 쉼 중 폰 화면이 저절로 꺼지지 않게 한다(spec Q5, plan T1).
// 지원하지 않는 폰이거나 허락되지 않아도 쉼은 계속되어야 하므로 오류는 일부러 삼킨다.
export function keepScreenOn() {
  let lock = null;
  let wanted = true;

  async function acquire() {
    try {
      lock = (await navigator.wakeLock?.request('screen')) ?? null;
    } catch {
      lock = null;
    }
  }

  // 다른 화면으로 갔다 돌아오면 잠금이 풀려 있으므로 다시 건다.
  function onVisible() {
    if (wanted && document.visibilityState === 'visible') acquire();
  }

  document.addEventListener('visibilitychange', onVisible);
  acquire();

  return function release() {
    wanted = false;
    document.removeEventListener('visibilitychange', onVisible);
    lock?.release().catch(() => {});
  };
}
