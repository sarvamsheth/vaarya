// The four pieces, in millimetres, modelled from the store's own product photos.
// Ring R0002A, pendant P0002, studs E0002 and black diamond cufflinks C0006.
import * as THREE from '../vendor/three.module.min.js';
import { gemGeometry, gemMaterial } from './gem.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Z = V(0, 0, 1);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };

const big = gemMaterial(6), small = gemMaterial(4), black = gemMaterial(1, true);
export const metal = new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.16 });
const whiteGold = new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.16, color: 0xdfe3e5 });
const bed = new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.4, color: 0x24282b });

const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
const lathe = (pts, m) => mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 96).rotateX(Math.PI / 2), m);
const tube = (pts, r, m, n = 40) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, 12), m);

// Many copies of one shape that appear one after another. list: [position, normal, radius]
function row(geometry, material, list, spread = 0.6) {
  const o = new THREE.InstancedMesh(geometry, material, list.length);
  o.frustumCulled = false;
  const q = list.map(([, n], i) => new THREE.Quaternion().setFromUnitVectors(Z, n.clone().normalize())
    .multiply(new THREE.Quaternion().setFromAxisAngle(Z, i * 0.39)));
  const m = new THREE.Matrix4(), p = V(0, 0, 0), s = V(1, 1, 1);
  let last = -1;
  o.grow = t => {
    if (t === last) return;
    last = t; o.visible = t > 0.001;
    list.forEach(([at, n, r], i) => {
      const k = ease((t - spread * i / list.length) / (1 - spread));
      p.copy(at).addScaledVector(n, (1 - k) * 5);
      o.setMatrixAt(i, m.compose(p, q[i], s.setScalar(Math.max(r * k, 1e-5))));
    });
    o.instanceMatrix.needsUpdate = true;
  };
  o.grow(0);
  return o;
}
const ball = new THREE.SphereGeometry(1, 12, 8);

// Round halo head: centre stone at the origin facing +Z, fourteen stones around it.
function halo() {
  const g = new THREE.Group(), N = 14, R = 3.02, stones = [], beads = [];
  for (let i = 0; i < N; i++) {
    const a = (i + 0.5) / N * Math.PI * 2, b = i / N * Math.PI * 2;
    stones.push([V(Math.cos(a) * R, Math.sin(a) * R, 0), Z, 0.72]);
    for (const r of [2.5, 3.58]) beads.push([V(Math.cos(b) * r, Math.sin(b) * r, 0.1), Z, r > 3 ? 0.17 : 0.12]);
  }
  const cup = lathe([[2.2, -0.2], [2.2, -1.1], [2.5, -1.3], [3.4, -1.2], [3.7, -0.9], [3.78, -0.5], [3.74, -0.16], [3.62, -0.1], [3.02, -0.35], [2.4, -0.15], [2.2, -0.2]], metal);
  const prongs = new THREE.Group();
  for (let k = 0; k < 4; k++) {
    const a = (k + 0.5) * Math.PI / 2, at = (r, z) => V(Math.cos(a) * r, Math.sin(a) * r, z);
    prongs.add(tube([at(1.9, -1), at(2.26, 0.1), at(2.24, 0.62), at(1.98, 0.86)], 0.17, metal, 16), mesh(ball, metal, ...at(1.96, 0.87)));
    prongs.children.at(-1).scale.setScalar(0.19);
  }
  const s = row(gemGeometry, small, stones, 0.5), b = row(ball, metal, beads, 0.5);
  g.add(cup, prongs, s, b);
  g.grow = t => {
    g.visible = t > 0.001;
    const k = ease(t * 1.6);
    cup.scale.set(0.6 + 0.4 * k, 0.6 + 0.4 * k, Math.max(k, 0.001));
    cup.position.z = prongs.position.z = -(1 - k) * 6;
    cup.visible = prongs.visible = k > 0.01;
    s.grow(clamp(t * 1.5 - 0.5)); b.grow(clamp(t * 2 - 1));
  };
  return g;
}
const centre = () => { const o = mesh(gemGeometry, big, 0, 0, 0.42); o.scale.setScalar(2.2); return o; };

// Half of the band, built from the top down so it can draw itself.
function halfBand(side, zc) {
  const S = 110, K = 20, R = 9.5, pos = [], idx = [];
  for (let i = 0; i <= S; i++) {
    const a = side * i / S * Math.PI, f = i / S, w = 0.98 - 0.12 * Math.sin(f * Math.PI), h = 0.84;
    for (let k = 0; k < K; k++) {
      const c = k / K * Math.PI * 2, sq = x => Math.sign(x) * Math.abs(x) ** 0.55;
      const r = R + sq(Math.cos(c)) * h;
      pos.push(Math.sin(a) * r, sq(Math.sin(c)) * w, zc + Math.cos(a) * r);
      if (i < S) {
        const p = i * K + k, q = i * K + (k + 1) % K;
        side > 0 ? idx.push(p, q, p + K, q, q + K, p + K) : idx.push(p, p + K, q, q, p + K, q + K);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const o = mesh(g, metal);
  o.frustumCulled = false;
  o.grow = t => { o.visible = t > 0.001; g.setDrawRange(0, Math.round(t * S) * K * 6); };
  return o;
}
function band() {
  const g = new THREE.Group(), zc = -12.9, halves = [halfBand(1, zc), halfBand(-1, zc)], stones = [], beads = [];
  for (let i = 0; i < 10; i++) for (const s of [1, -1]) {
    const a = s * (0.13 + i * 0.139), n = V(Math.sin(a), 0, Math.cos(a)), e = a + s * 0.07;
    stones.push([n.clone().multiplyScalar(10.36).add(V(0, 0, zc)), n, 0.7]);
    for (const y of [0.66, -0.66]) beads.push([V(Math.sin(e) * 10.36, y, zc + Math.cos(e) * 10.36), n, 0.17]);
  }
  const arch = new THREE.Group();
  arch.add(tube([V(-2.7, 0, -1), V(-1.7, 0, -2.3), V(0, 0, -2.95), V(1.7, 0, -2.3), V(2.7, 0, -1)], 0.36, metal),
    tube([V(0, -2.7, -1), V(0, -1.6, -2.2), V(0, 0, -2.75), V(0, 1.6, -2.2), V(0, 2.7, -1)], 0.36, metal));
  const s = row(gemGeometry, small, stones), b = row(ball, metal, beads);
  g.add(...halves, arch, s, b);
  g.grow = t => {
    g.visible = t > 0.001;
    halves.forEach(h => h.grow(ease(t * 1.3)));
    arch.visible = t > 0.05; arch.scale.setScalar(Math.max(ease(t * 3), 0.001));
    s.grow(clamp(t * 1.5 - 0.5)); b.grow(clamp(t * 1.6 - 0.6));
  };
  return g;
}

function necklace() {
  const g = new THREE.Group(), stick = new THREE.Group(), stones = [], links = [];
  const shape = new THREE.Shape([[-0.76, 0], [0.76, 0], [0.92, 9.4], [-0.92, 9.4]].map(p => new THREE.Vector2(...p)));
  stick.add(mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.9, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 3 }), metal, 0, 0, -1),
    tube([V(0, 9.1, -1), V(0, 9.3, -2.6), V(0, 7.6, -3), V(0, 5, -1.6), V(0, 4.2, -1)], 0.26, metal));
  for (let i = 0; i < 7; i++) stones.push([V(0, 0.75 + i * 1.31, 0.12), Z, 0.67 + i * 0.012]);
  stick.position.y = 5.5;
  const s = row(gemGeometry, small, stones); stick.add(s);
  const ring = mesh(new THREE.TorusGeometry(0.62, 0.17, 12, 32).rotateY(0.9), metal, 0, 4.75, -0.6);
  // Chain: links laid along a gentle curve to each side, every second one turned.
  const link = new THREE.TorusGeometry(1, 0.27, 8, 20).scale(1, 0.68, 1), list = [];
  for (const side of [1, -1]) {
    const c = new THREE.CatmullRomCurve3([V(side * 0.15, 14.3, -2.5), V(side * 11, 25.5, -3), V(side * 26, 45, -5), V(side * 38, 70, -9)]);
    const n = Math.floor(c.getLength() / 0.98);
    for (let i = 0; i < n; i++) list.push([c.getPointAt(i / n), c.getTangentAt(i / n), i, i / n]);
  }
  list.sort((a, b) => a[3] - b[3]);
  const chain = new THREE.InstancedMesh(link, metal, list.length), o = new THREE.Object3D();
  chain.frustumCulled = false;
  list.forEach(([p, t, i], k) => {
    o.position.copy(p); o.scale.setScalar(0.66);
    o.quaternion.setFromUnitVectors(V(1, 0, 0), t); o.rotateX(i % 2 ? Math.PI / 2.4 : 0.15); o.updateMatrix();
    chain.setMatrixAt(k, o.matrix);
  });
  g.add(stick, ring, chain);
  g.grow = t => {
    g.visible = t > 0.001;
    const k = ease(t * 2);
    stick.scale.set(1, Math.max(k, 0.001), 1); ring.scale.setScalar(Math.max(k, 0.001));
    s.grow(clamp(t * 1.6 - 0.5)); chain.count = Math.round(ease(t * 1.5 - 0.5) * list.length);
  };
  return g;
}

function post(m = metal) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.32, 0.32, 8, 20).rotateX(Math.PI / 2), m, 0, 0, -5));
  const nut = lathe([[0.3, 0.5], [0.9, 0.45], [1.3, 0], [2.4, 0.15], [2.7, 0], [2.7, -0.35], [1.6, -0.9], [0, -1.1]], m);
  nut.position.z = -7; g.add(nut);
  g.grow = t => { g.visible = t > 0.001; g.scale.set(1, 1, Math.max(ease(t * 1.4), 0.001)); nut.rotation.z = t * 7; };
  return g;
}

function cufflink() {
  const g = new THREE.Group(), A = 5.9, B = 8.2, stones = [];
  const oval = (a, b) => { const s = new THREE.Shape(); s.absellipse(0, 0, a, b, 0, Math.PI * 2); return s; };
  const rim = oval(A + 0.55, B + 0.55); rim.holes.push(oval(A, B));
  const bevel = { bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.14, bevelSegments: 4, curveSegments: 72 };
  g.add(mesh(new THREE.ExtrudeGeometry(rim, { depth: 2.2, ...bevel }), whiteGold, 0, 0, -1.7),
    mesh(new THREE.ExtrudeGeometry(oval(A + 0.1, B + 0.1), { depth: 0.3, bevelEnabled: false, curveSegments: 72 }), bed, 0, 0, -0.4),
    mesh(new THREE.CylinderGeometry(0.55, 0.7, 13, 24).rotateX(Math.PI / 2), whiteGold, 0, 0, -8));
  const bar = mesh(new THREE.CapsuleGeometry(1.35, 11, 8, 24), whiteGold, 0, 0, -14.6);
  bar.scale.z = 0.62; g.add(bar);
  const d = 1.34;
  for (let j = -8; j <= 8; j++) for (let i = -6; i <= 6; i++) {
    const x = (i + (j & 1) / 2) * d, y = j * d * 0.866;
    if ((x / (A - 0.4)) ** 2 + (y / (B - 0.4)) ** 2 <= 1) stones.push([V(x, y, 0.3), Z, 0.74]);
  }
  const s = row(gemGeometry, black, stones, 0.7); g.add(s);
  g.grow = t => { g.visible = t > 0.001; s.grow(clamp(t * 1.5 - 0.5)); };
  return g;
}

export function buildPieces() {
  const head = new THREE.Group(), twin = new THREE.Group(), links = [cufflink(), cufflink()];
  const parts = { stone: centre(), halo: halo(), band: band(), necklace: necklace(), post: post() };
  head.add(...Object.values(parts));
  const twinParts = [halo(), post()];
  twin.add(centre(), ...twinParts);
  return { head, twin, links, parts, twinParts };
}
