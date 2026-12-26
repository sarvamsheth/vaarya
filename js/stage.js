// Home page: one diamond, reset into each piece as the visitor scrolls.
import * as THREE from '../vendor/three.module.min.js';
import { createGlide } from './glide.js';
import { buildPieces, metal, clamp, ease } from './pieces.js';

const story = document.querySelector('.story'), canvas = document.querySelector('.story canvas');
const scenes = [...document.querySelectorAll('.scene')];
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// Which scene is in front. While the page glides, it is the scene it is heading for, so the piece starts changing at once.
let target = 0, heading = null;
const aim = () => {
  const mid = innerHeight / 2;
  let best = 1e9;
  if (heading !== null) target = heading;
  else scenes.forEach((el, i) => { const r = el.getBoundingClientRect(), d = Math.abs((r.top + r.bottom) / 2 - mid); if (d < best) { best = d; target = i; } });
  scenes.forEach((el, i) => el.classList.toggle('is-on', i === target));
  story.dataset.at = target;
};
addEventListener('scroll', aim, { passive: true });
createGlide(scenes, document.querySelector('.rest'), calm, i => { heading = i; aim(); });
aim();
const GOLD = { white: new THREE.Color(0xdfe3e5), yellow: new THREE.Color(0xf0cd8a) };
const GROUND = ['#cfe3e7', '#edf0ee', '#c3dadd', '#e4e2d8', '#12303b'].map(c => new THREE.Color(c));

// x and y: place on screen, -1 to 1. size: share of the smaller side that 10 mm takes up. turn: x, y, z angles.
const WIDE = [
  { x: .02, y: .16, size: 3, turn: [-.5, .24, 0] },
  { x: .44, y: .46, size: .62, turn: [-.8, .42, .3] },
  { x: -.44, y: -.36, size: .52, turn: [.02, .3, 0] },
  { x: -.27, y: .22, size: .8, turn: [.06, .16, 0] },
  { x: .3, y: 1.9, size: .3, turn: [0, 1.5, 0] },
];
const TALL = [
  { x: 0, y: .34, size: 3.2, turn: [-.5, .24, 0] },
  { x: .3, y: .6, size: .72, turn: [-.8, .42, .3] },
  { x: 0, y: .1, size: .5, turn: [.02, .3, 0] },
  { x: -.42, y: .4, size: .74, turn: [.06, .16, 0] },
  { x: 0, y: 1.9, size: .3, turn: [0, 1.5, 0] },
];

function start() {
  if (new URLSearchParams(location.search).has('no3d')) throw new Error('turned off in the address');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 1, 400);
  camera.position.z = 100;

  // Studio for the metal: a pale room, long soft boxes, dark cards for edges.
  const studio = new THREE.Scene();
  studio.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({ color: 0xb9bec0, side: THREE.BackSide })));
  const card = (v, w, h, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
  };
  card(4.5, 34, 14, 0, 28, 8); card(3, 10, 30, -26, 4, 12); card(3.4, 9, 28, 25, 8, 10); card(2.6, 36, 14, 0, -4, -30); card(2.2, 26, 8, 6, -20, 20); card(1.7, 14, 14, 0, 7, 30);
  card(.03, 6, 34, -16, 0, 26); card(.03, 5, 30, 17, -6, 26); card(.06, 44, 10, 0, -30, 0); card(.05, 7, 30, 32, -4, -14); card(.05, 7, 30, -32, -4, -14);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio, 0.015).texture;

  const { head, twin, links, parts, twinParts } = buildPieces();
  scene.add(head, twin, ...links);
  metal.color.copy(GOLD.white);

  let W, H, unit, poses, sharp = Math.min(devicePixelRatio, 2);
  function size() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    renderer.setPixelRatio(sharp); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    unit = Math.tan(camera.fov * Math.PI / 360) * 100;           // half the view height, in scene units
    poses = W / H < .85 ? TALL : WIDE;
  }
  size(); addEventListener('resize', size);

  // Which scene is in front decides the target; the move itself always plays through.
  let s = target, speed = 0;

  // Drag to turn, with a little momentum. The piece settles back when let go for a while.
  let yaw = 0, pitch = 0, vy = 0, vp = 0, held = null;
  story.addEventListener('pointerdown', e => {
    if (e.button || e.target.closest('a,button,input,label')) return;
    if (e.pointerType === 'mouse') e.preventDefault();
    held = { x: e.clientX, y: e.clientY }; story.classList.add('is-held');
  });
  addEventListener('pointermove', e => {
    if (!held) return;
    vy = clamp((e.clientX - held.x) * .006, -.05, .05); vp = e.pointerType === 'mouse' ? (e.clientY - held.y) * .006 : 0;
    yaw += (e.clientX - held.x) * .006; pitch = clamp(pitch + vp, -1.1, 1.1); held = { x: e.clientX, y: e.clientY };
  });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { held = null; story.classList.remove('is-held'); });

  let gold = GOLD.white;
  document.querySelectorAll('input[name=metal]').forEach(i => i.addEventListener('change', () => { gold = GOLD[i.value]; }));

  const near = (i, k = 2.1) => clamp(1.18 - Math.abs(s - i) * k);      // how built piece i is
  const mix = f => { const i = Math.min(Math.floor(s), 3), t = ease(s - i); return f(poses[i]) * (1 - t) + f(poses[i + 1]) * t; };
  const ground = new THREE.Color();
  const intro = { t: calm.matches ? 1 : 0 };

  function draw(time, dt) {
    if (calm.matches) { s = target; speed = 0; }
    else {                                                              // critically damped spring
      const w = 4.2, x = s - target, a = (speed + w * x) * dt, e = Math.exp(-w * dt);
      s = target + (x + a) * e; speed = (speed - w * a) * e;
    }
    s = clamp(s, 0, 4);
    intro.t = Math.min(1, intro.t + dt / 1.6);
    if (!held) {
      yaw += vy; pitch += vp; vy *= Math.exp(-7 * dt); vp *= Math.exp(-5 * dt);
      if (Math.abs(vy) < .002) yaw += (Math.round(yaw / (Math.PI * 2)) * Math.PI * 2 - yaw) * (1 - Math.exp(-.9 * dt));
      pitch *= Math.exp(-1.2 * dt);
    }
    const t = calm.matches ? 0 : time, half = W / H < .85 ? unit * Math.min(W / H, .5) : unit;
    const inn = 1 - (1 - intro.t) ** 4, move = Math.sin(clamp(s - Math.floor(s)) * Math.PI);
    head.position.set(mix(p => p.x) * unit * W / H, mix(p => p.y) * unit + Math.sin(t * .8) * .25, 0);
    head.scale.setScalar(mix(p => p.size) * half / 10 * (.5 + .5 * inn));
    const loose = 1 - clamp(s);                                         // the bare stone turns more freely
    head.rotation.set(mix(p => p.turn[0]) + Math.sin(t * .55) * .025 + pitch,
      mix(p => p.turn[1]) + Math.sin(t * .42) * (.05 + loose * .2) + yaw + move * .3, mix(p => p.turn[2]) + (1 - inn) * -1.2);
    parts.stone.rotation.z += dt * .1 * loose * !calm.matches;          // about its own axis, so nothing has to unwind later
    head.visible = s < 3.9;

    parts.halo.grow(clamp((s - .3) * 1.7));
    parts.band.grow(near(1)); parts.necklace.grow(near(2)); parts.post.grow(near(3));

    const pair = near(3), k = ease(pair), tall = W / H < .85;
    twin.visible = pair > .01;
    twin.position.copy(head.position).add(new THREE.Vector3(k * (tall ? .84 : .62) * unit * W / H, 0, 0));
    twin.scale.copy(head.scale).multiplyScalar(Math.max(k, .001));
    twin.rotation.set(.1 + pitch, 1.02 - Math.sin(t * .42) * .05 + yaw, 0);
    twinParts.forEach(p => p.grow(pair));

    const men = near(4), m = ease(men);
    links.forEach((l, i) => {
      l.grow(men);
      const c = tall ? 0 : .44, off = tall ? .4 : .22;
      l.position.set((c + (i ? off : -off)) * unit * W / H, ((tall ? .42 : .06) - (1 - m) * 1.9 + Math.sin(t * .7 + i) * .012) * unit, i ? -4 : 0);
      l.scale.setScalar(half / 10 * (tall ? .4 : .46));
      l.rotation.set(.08 + pitch, (i ? -.95 : .28) + Math.sin(t * .45 + i) * .05 + yaw + (1 - m) * .8, i ? .05 : -.04);
    });

    metal.color.lerp(gold, 1 - Math.exp(-6 * dt));
    const i = Math.min(Math.floor(s), 3);
    story.style.backgroundColor = '#' + ground.copy(GROUND[i]).lerp(GROUND[i + 1], ease(s - i)).getHexString();
    renderer.render(scene, camera);
  }

  // Draw only while the story is on screen, and lower the sharpness if the computer is struggling.
  let seen = true, last = 0, slow = 0;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(story);
  renderer.setAnimationLoop(now => {
    if (!seen || document.hidden) { last = 0; return; }
    const gap = last ? now - last : 16; last = now;
    draw(now / 1000, Math.min(gap, 50) / 1000);
    if (now > 2500) slow = gap > 24 && gap < 400 ? slow + 1 : Math.max(0, slow - .5);
    if (slow > 30 && sharp > .8) { sharp = Math.max(.8, sharp * .8); slow = 0; size(); }
  });
  document.documentElement.classList.add('has-3d');
  if (new URLSearchParams(location.search).has('debug'))
    window.vaarya = { renderer, jump(i, turn = 0) { target = s = i; speed = 0; yaw = turn; intro.t = 1; for (let n = 0; n < 40; n++) draw(1, .05); }, at: () => ({ s, target, sharp, turn: head.rotation.toArray().slice(0, 3) }) };
}

try { start(); } catch (e) { console.warn('3D is off, showing photos instead.', e); document.documentElement.classList.add('no-3d'); }

// Metal choice: change the photo link and the name of the piece along with the colour.
document.querySelectorAll('input[name=metal]').forEach(i => i.addEventListener('change', () => {
  document.querySelectorAll('[data-white]').forEach(a => { a.href = 'shop.html#' + a.dataset[i.value]; });
  document.querySelectorAll('[data-metal]').forEach(el => { el.textContent = i.value; });
}));
