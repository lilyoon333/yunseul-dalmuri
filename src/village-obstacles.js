// 걸을 때 피해야 하는 것들: 연못·벤치·텐트·풍경(시설), 등불, 나무. 꽃과 풀은 밟고 지나간다.
import { fixedObstacles, LANTERNS } from './village-layout.js';
import { buildTrees } from './village-scatter.js';

export function walkObstacles() {
  return [
    ...fixedObstacles(),
    ...LANTERNS.map((lantern) => ({ kind: 'lantern', id: 'lantern', x: lantern.x, z: lantern.z, r: 0.3 })),
    ...buildTrees().map((tree) => ({ kind: 'tree', id: 'tree', x: tree.x, z: tree.z, r: tree.r })),
  ];
}
