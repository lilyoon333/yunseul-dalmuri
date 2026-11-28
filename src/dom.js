// 화면 조각 만들기. 글자는 textContent로만 넣어서 HTML이 그대로 실행되지 않게 한다.
export function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  const { text, className, ...attrs } = props;
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  for (const [name, value] of Object.entries(attrs)) {
    node.setAttribute(name, value);
  }
  node.append(...children);
  return node;
}
