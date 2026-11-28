// 내 폰에 값 하나를 기억하는 작은 저장소(동물, 닉네임 같은 것). 남기는 것은 그 값 하나뿐이다(ADR 0001).
// 저장 공간이 막힌 폰(시크릿 모드 등)에서는 접근 자체가 오류를 낸다. 그래도 쉼은 계속되어야 한다.
const defaultStorage = () => globalThis.localStorage;

export function createLocalValue({ key, isValid, getStorage = defaultStorage }) {
  let thisVisit = null; // 저장이 안 될 때 이번 방문에만 쓰는 값

  function readSaved() {
    try {
      const value = getStorage()?.getItem(key);
      return isValid(value) ? value : null;
    } catch {
      return null; // 읽을 수 없으면 아직 안 고른 것으로 본다
    }
  }

  // 폰에 기억했으면 true, 이번 방문에만 쓰게 되면 false
  function save(value) {
    if (!isValid(value)) return false;
    thisVisit = value;
    try {
      getStorage().setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }

  return { load: () => readSaved() ?? thisVisit, save };
}
