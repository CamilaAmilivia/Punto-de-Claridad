// Herramientas de modelado: ruido, texturas de píxel, relieve y barridos de hebras.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const TAU = Math.PI * 2;
export const V = (...a) => new THREE.Vector3(...a);
export const lerp = (a, b, k) => a + (b - a) * k;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y = 0, z = 0) {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const f = (t) => t * t * (3 - 2 * t);
  const [u, v, w] = [f(x - i), f(y - j), f(z - k)];
  const e = (a, b, c) => hash(i + a, j + b, k + c);
  return lerp(lerp(lerp(e(0, 0, 0), e(1, 0, 0), u), lerp(e(0, 1, 0), e(1, 1, 0), u), v), lerp(lerp(e(0, 0, 1), e(1, 0, 1), u), lerp(e(0, 1, 1), e(1, 1, 1), u), v), w);
}
export function fbm(x, y = 0, z = 0, o = 4) { let s = 0; let a = 0.5; for (let i = 0; i < o; i++) { s += a * noise(x, y, z); x = x * 2.03 + 17.1; y = y * 2.03 + 5.3; z = z * 2.03 + 9.7; a *= 0.5; } return s / (1 - 0.5 ** o); }

/** fn(u, v) devuelve { c: [r, g, b] en 0..1 sRGB, h: altura, r: rugosidad }. Arma color, relieve y rugosidad. */
export function surface(size, strength, fn, repeat = [1, 1]) {
  const n = size * size;
  const col = new Uint8ClampedArray(n * 4); const rough = new Uint8ClampedArray(n * 4); const nor = new Uint8ClampedArray(n * 4);
  const H = new Float32Array(n);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x; const s = fn(x / size, y / size);
    col.set([s.c[0] * 255, s.c[1] * 255, s.c[2] * 255, 255], i * 4);
    rough.set([255, (s.r ?? 1) * 255, 0, 255], i * 4);
    H[i] = s.h;
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const g = (a, b) => H[((b + size) % size) * size + ((a + size) % size)];
    const dx = (g(x - 1, y) - g(x + 1, y)) * strength; const dy = (g(x, y - 1) - g(x, y + 1)) * strength;
    const l = 127.5 / Math.hypot(dx, dy, 1);
    nor.set([127.5 + dx * l, 127.5 - dy * l, 127.5 + l, 255], (y * size + x) * 4);
  }
  const tex = (data, srgb) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = size;
    cv.getContext('2d').putImageData(new ImageData(data, size, size), 0, 0);
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return { map: tex(col, true), normalMap: tex(nor), roughnessMap: tex(rough) };
}
export function paint(w, h, fn, srgb = true) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Acumula hebras (tubos) y mallas en una sola geometría. */
export class Yarn {
  p = []; uv = []; idx = [];
  sweep(pts, radius, sides = 5, twist = 1) {
    const base = this.p.length / 3; const n = pts.length;
    const t = V(); const a = V(); const b = V(); const up = V(0, 1, 0); let len = 0;
    for (let i = 0; i < n; i++) {
      t.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize();
      if (i) len += pts[i].distanceTo(pts[i - 1]);
      a.crossVectors(Math.abs(t.y) > 0.95 ? V(1, 0, 0) : up, t).normalize(); b.crossVectors(t, a);
      const r = typeof radius === 'function' ? radius(i / (n - 1)) : radius;
      for (let s = 0; s < sides; s++) {
        const q = (s / sides) * TAU; const [c, d] = [Math.cos(q) * r, Math.sin(q) * r];
        this.p.push(pts[i].x + a.x * c + b.x * d, pts[i].y + a.y * c + b.y * d, pts[i].z + a.z * c + b.z * d);
        this.uv.push((len / (0.05 * twist)), s / sides);
      }
      if (i) for (let s = 0; s < sides; s++) { const s1 = (s + 1) % sides; const [A, B, C, D] = [base + (i - 1) * sides + s, base + (i - 1) * sides + s1, base + i * sides + s, base + i * sides + s1]; this.idx.push(A, B, C, B, D, C); }
    }
    return this;
  }
  /** Dos cabos retorcidos entre sí a lo largo de una curva: el aspecto del hilo de algodón trabajado. */
  ply(pts, r, turns, lift = 1) {
    for (const ph of [0, Math.PI]) this.sweep(pts.map((q, i) => { const k = (i / (pts.length - 1)) * turns * TAU + ph; const d = pts[Math.min(pts.length - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]); const s = V(-d.z, 0, d.x).normalize(); return V(q.x + s.x * Math.cos(k) * r, q.y + Math.sin(k) * r * lift, q.z + s.z * Math.cos(k) * r); }), r * 0.95);
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx); g.computeVertexNormals(); return g;
  }
}
/** Superficie paramétrica: fn(u, v) devuelve un Vector3. */
export function sheet(nu, nv, fn, uvScale = [1, 1]) {
  const p = []; const uv = []; const idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = fn(i / nu, j / nv); p.push(q.x, q.y, q.z); uv.push((i / nu) * uvScale[0], (j / nv) * uvScale[1]); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; idx.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export const merge = (list) => mergeGeometries(list.map((g) => { const c = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(c.attributes)) if (!['position', 'normal', 'uv'].includes(k)) c.deleteAttribute(k); return c; }));
export const lathe = (profile, seg = 96) => new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), seg);
export const curve = (pts, n) => new THREE.CatmullRomCurve3(pts).getPoints(n);
export function roundRect(w, h, r) { const s = new THREE.Shape(); const x = -w / 2; const y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; }
export function roundPlane(w, h, r) { const g = new THREE.ShapeGeometry(roundRect(w, h, r), 20); const p = g.attributes.position; const uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return g; }
/** Placa con esquinas redondeadas y canto biselado, apoyada en y = 0 y acostada. */
export function slab(w, d, h, r, bevel) { const g = new THREE.ExtrudeGeometry(roundRect(w - bevel * 2, d - bevel * 2, r), { depth: h - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 20 }); g.translate(0, 0, bevel); g.rotateX(-Math.PI / 2); return g; }
