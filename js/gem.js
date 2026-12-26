// A round brilliant diamond: 57 real facets as planes, with light traced through them in the shader.
import * as THREE from '../vendor/three.module.min.js';

const rad = Math.PI / 180, G = 0.02;
const planes = [];
const add = (tilt, az, d, down) => {
  const s = Math.sin(tilt), c = Math.cos(tilt) * (down ? -1 : 1);
  planes.push(new THREE.Vector4(s * Math.cos(az), s * Math.sin(az), c, d));
};
const A = 34.5 * rad, P = 40.75 * rad;               // crown and pavilion angles
const tableH = G + (1 - 0.56) * Math.tan(A);
const starB = 22.7 * rad, upC = 41.6 * rad, lowC = 41.95 * rad, half = Math.cos(11.25 * rad);
add(0, 0, tableH);
for (let k = 0; k < 8; k++) {
  const a = k * 45 * rad;
  add(A, a, Math.sin(A) + Math.cos(A) * G);
  add(starB, a + 22.5 * rad, Math.sin(starB) * 0.56 * Math.cos(22.5 * rad) + Math.cos(starB) * tableH);
  add(P, a, Math.sin(P) + Math.cos(P) * G, true);
  for (const o of [11.25, -11.25]) {
    add(upC, a + o * rad, Math.sin(upC) * half + Math.cos(upC) * G);
    add(lowC, a + o * rad, Math.sin(lowC) * half + Math.cos(lowC) * G, true);
  }
}

// Cut each facet's polygon out of its plane.
function brilliantGeometry() {
  const all = planes.map(p => ({ n: new THREE.Vector3(p.x, p.y, p.z), d: p.w }));
  for (let k = 0; k < 32; k++) {
    const a = (k + 0.5) * 11.25 * rad;
    all.push({ n: new THREE.Vector3(Math.cos(a), Math.sin(a), 0), d: Math.cos(5.625 * rad) });
  }
  const pos = [], nor = [];
  all.forEach((f, i) => {
    const u = new THREE.Vector3(0, 0, 1);
    if (Math.abs(f.n.z) > 0.9) u.set(1, 0, 0);
    u.cross(f.n).normalize();
    const v = f.n.clone().cross(u), c = f.n.clone().multiplyScalar(f.d);
    let poly = [[-3, -3], [3, -3], [3, 3], [-3, 3]].map(([x, y]) => c.clone().addScaledVector(u, x).addScaledVector(v, y));
    all.forEach((g, j) => {
      if (i === j || !poly.length) return;
      const out = [];
      poly.forEach((a, k) => {
        const b = poly[(k + 1) % poly.length], da = g.n.dot(a) - g.d, db = g.n.dot(b) - g.d;
        if (da <= 1e-6) out.push(a);
        if ((da < -1e-6 && db > 1e-6) || (da > 1e-6 && db < -1e-6)) out.push(a.clone().lerp(b, da / (da - db)));
      });
      poly = out;
    });
    for (let k = 1; k < poly.length - 1; k++) for (const q of [poly[0], poly[k], poly[k + 1]]) {
      pos.push(q.x, q.y, q.z); nor.push(f.n.x, f.n.y, f.n.z);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}
export const gemGeometry = brilliantGeometry();

const vertexShader = /* glsl */`
out vec3 vP; out vec3 vV; flat out vec3 vN; flat out mat3 vR;
void main() {
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
  m = m * instanceMatrix;
  #endif
  vec4 w = m * vec4(position, 1.);
  mat3 r = mat3(m);
  r /= max(length(r[0]), 1e-6);
  vR = r; vP = position; vN = normal;
  vV = transpose(r) * (w.xyz - cameraPosition);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const fragmentShader = /* glsl */`
in vec3 vP; in vec3 vV; flat in vec3 vN; flat in mat3 vR;
uniform vec4 uPlanes[57];
uniform float uBlack;
const float IOR = 2.42;

// The room the stone sees: soft boxes and black cards around the camera, plus a few pinpoint lamps.
vec3 room(vec3 d) {
  float a = atan(d.y, d.x), up = d.y * .5 + .5;
  vec3 c = mix(vec3(.30, .38, .41), vec3(1., 1.03, 1.05), smoothstep(.1, .95, up * .75 + d.z * .25));
  float cards = smoothstep(-.12, .12, sin(a * 5. + d.z * 3.) + .15) * smoothstep(-.1, .1, sin(d.z * 9. + 1.2) + .35);
  c *= mix(.2, 1.75, cards);
  c *= 1. - .6 * smoothstep(.965, .985, d.z);
  float s = 0.;
  s += pow(max(dot(d, normalize(vec3(.5, .7, .6))), 0.), 900.);
  s += pow(max(dot(d, normalize(vec3(-.65, .45, .62))), 0.), 900.);
  s += pow(max(dot(d, normalize(vec3(.1, -.5, .86))), 0.), 1200.);
  s += pow(max(dot(d, normalize(vec3(-.25, .8, .5))), 0.), 1200.);
  s += pow(max(dot(d, normalize(vec3(.8, -.1, .55))), 0.), 1200.);
  return c + s * 9.;
}
float fresnel(float c, float n) {
  float r = (n - 1.) / (n + 1.); r *= r;
  return r + (1. - r) * pow(1. - clamp(c, 0., 1.), 5.);
}
void main() {
  vec3 v = normalize(vV), n = vN;
  float F = fresnel(-dot(v, n), IOR);
  vec3 mirror = room(vR * reflect(v, n));
  vec3 col = mirror * F;
  if (uBlack > .5) {
    col = vec3(.012, .016, .019) + mirror * mirror * (F * .75 + .03);
  } else {
    vec3 d = refract(v, n, 1. / IOR), p = vP;
    float T = 1. - F;
    for (int b = 0; b < BOUNCES; b++) {
      float t = 1e3; vec3 nn = vec3(0., 0., 1.);
      for (int i = 0; i < 57; i++) {
        float c = dot(uPlanes[i].xyz, d);
        if (c > 1e-4) {
          float q = (uPlanes[i].w - dot(uPlanes[i].xyz, p)) / c;
          if (q < t) { t = max(q, 0.); nn = uPlanes[i].xyz; }
        }
      }
      float qa = dot(d.xy, d.xy), qb = dot(p.xy, d.xy), qc = dot(p.xy, p.xy) - 1.;
      float q = (-qb + sqrt(max(qb * qb - qa * qc, 0.))) / max(qa, 1e-5);
      if (q > 1e-4 && q < t) { t = q; nn = vec3(normalize(p.xy + d.xy * q), 0.); }
      p += d * t;
      vec3 o = refract(d, -nn, IOR);
      if (dot(o, o) > 0.) {
        vec3 r = refract(d, -nn, IOR - .035), l = refract(d, -nn, IOR + .035);
        if (dot(l, l) == 0.) l = o;
        float f = fresnel(dot(o, nn), IOR);
        col += T * (1. - f) * vec3(room(vR * r).r, room(vR * o).g, room(vR * l).b);
        T *= f;
      }
      if (T < .02) break;
      d = reflect(d, nn);
    }
    col += T * vec3(.34, .42, .45);
  }
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export const gemMaterial = (bounces, black = false) => new THREE.ShaderMaterial({
  vertexShader, fragmentShader: fragmentShader, defines: { BOUNCES: bounces },
  uniforms: { uPlanes: { value: planes }, uBlack: { value: black ? 1 : 0 } },
});
