// 소원 나무: 광장 한가운데의 크리스마스 트리. 3단 초록 나무, 꼭대기 별, 줄전구, 바람에 살랑이는 노란 소원 종이.
// 비어 있는 연한 종이 21장이 걸려 있고, 소원이 걸릴 때마다 한 장씩 진한 노랑(적힌 종이)이 된다.
import * as THREE from '../../vendor/three/three.module.js';
import { WISH_TREE } from '../village-layout.js';
import { lowpoly } from './instancing.js';

const TIERS = [
  { y: 1.0, height: 1.9, radius: 1.55 },
  { y: 2.3, height: 1.7, radius: 1.2 },
  { y: 3.5, height: 1.5, radius: 0.85 },
];
const PAPER_WRITTEN = 0xffc928; // 소원이 적힌 종이(진한 노랑)
const PAPER_BLANK = 0xfff2b8;   // 아직 비어 있는 종이(연한 노랑, 걸고 싶어지게)
const PAPERS_PER_TIER = [9, 7, 5];

function body() {
  const group = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.2, 7), lowpoly(0x6b4a32));
  trunk.position.y = 0.6;
  group.add(trunk);
  const green = lowpoly(0x2f6d4f, { emissive: 0x0b2418 });
  TIERS.forEach((tier) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(tier.radius, tier.height, 8), green);
    cone.position.y = tier.y + tier.height / 2;
    group.add(cone);
  });
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), new THREE.MeshBasicMaterial({ color: 0xffe27a }));
  star.position.y = 5.25;
  star.scale.y = 1.4;
  group.add(star);
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(0.75, 12, 8),
    new THREE.MeshBasicMaterial({ color: 0xffc766, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  glow.position.y = 5.25;
  group.add(glow);
  return { group, star };
}

// 나무 겉면 위의 점(각 단에서 위로 갈수록 좁아지는 원뿔 표면)
function surface(tier, angle, fraction, outward) {
  const radius = tier.radius * (1 - fraction) + outward;
  return new THREE.Vector3(Math.cos(angle) * radius, tier.y + tier.height * fraction, Math.sin(angle) * radius);
}

function lights() {
  const points = [];
  TIERS.forEach((tier, index) => {
    const count = 10 - index * 2;
    for (let i = 0; i < count; i += 1) points.push(surface(tier, (i / count) * Math.PI * 2 + index, 0.35 + (i % 2) * 0.25, 0.05));
  });
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  return new THREE.Points(geometry, new THREE.PointsMaterial({ color: 0xfff0b0, size: 7, sizeAttenuation: false }));
}

// 소원 종이: 가는 끈에 매달린 작은 노란 판. 끈 끝을 기준으로 흔들리게 묶음(Group)으로 만든다.
function papers() {
  const paper = new THREE.BoxGeometry(0.26, 0.38, 0.03);
  const written = new THREE.MeshBasicMaterial({ color: PAPER_WRITTEN });
  const blank = new THREE.MeshBasicMaterial({ color: PAPER_BLANK });
  const items = [];
  TIERS.forEach((tier, index) => {
    const count = PAPERS_PER_TIER[index];
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + index * 0.5;
      const hang = new THREE.Group();
      hang.position.copy(surface(tier, angle, 0.18 + (i % 3) * 0.12, 0.1));
      const sheet = new THREE.Mesh(paper, blank);
      sheet.position.y = -0.22;
      hang.add(sheet);
      hang.rotation.y = -angle + Math.PI / 2; // 종이 앞면이 바깥을 본다
      items.push({ hang, sheet, phase: i * 1.3 + index });

    }
  });
  return { items, written, blank, dispose: () => { paper.dispose(); written.dispose(); blank.dispose(); } };
}

export function addWishTree(scene) {
  const tree = body();
  const hanging = papers();
  const group = new THREE.Group();
  group.add(tree.group, lights(), ...hanging.items.map((item) => item.hang));
  group.position.set(WISH_TREE.x, 0, WISH_TREE.z);
  scene.add(group);

  return {
    // 걸린 소원 수만큼 종이가 진한 노랑(적힌 종이)이 된다. 나무에는 종이가 최대 21장 걸린다.
    setWishCount(count) {
      hanging.items.forEach(({ sheet }, index) => { sheet.material = index < count ? hanging.written : hanging.blank; });
    },
    update(seconds, reducedMotion) {
      tree.star.rotation.y = reducedMotion ? 0 : seconds * 0.8;
      hanging.items.forEach(({ hang, phase }) => {
        hang.rotation.x = reducedMotion ? 0 : Math.sin(seconds * 1.6 + phase) * 0.12;
      });
    },
  };
}
