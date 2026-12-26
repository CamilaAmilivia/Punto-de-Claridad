// El escenario: mesa de madera, mantel de lino con puntilla al crochet, velas, cristales, bronce y flores.
// Unidad: 10 cm. La mesa está en y = 0 y la cámara mira hacia -z.
import * as THREE from 'three';
import { TAU, V, Yarn, clamp, curve, fbm, lathe, lerp, merge, noise, paint, roundPlane, roundRect, sheet, slab, smooth, surface } from './kit.js';
import { rng } from './cards.js';

const { sin, cos, PI, abs, hypot, sqrt, max, min } = Math;
const Phys = (o) => new THREE.MeshPhysicalMaterial(o);
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
const pub = (n) => `/__pub/img/${n}.webp`;
const photo = async (u) => { const t = await new THREE.TextureLoader().loadAsync(u); t.colorSpace = THREE.SRGBColorSpace; return t; };

// Dónde se apoya cada cosa: ahí el mantel queda planchado. [x, z, medio ancho, medio fondo]
const FLAT = [[0, 0, 1.75, 1.25], [2.5, 0.75, 0.6, 0.6], [-2.75, -1.15, 0.6, 0.6], [2.75, -1.45, 1.1, 0.8], [-2.55, 1.15, 0.65, 0.75], [4.25, -0.35, 0.6, 0.6], [-3.55, -0.2, 0.55, 0.55], [-1.55, -1.75, 0.4, 0.4], [3.75, 1.0, 0.45, 0.45]];
const RUN = { x0: -3.05, x1: 3.6, z0: -2.5, z1: 1.3 };
function clothY(x, z) {
  if (x < RUN.x0 - 0.6 || x > RUN.x1 + 0.6 || z > RUN.z1 + 0.9) return 0;
  let d = 9; for (const [a, b, w, h] of FLAT) d = min(d, hypot(max(0, abs(x - a) - w), max(0, abs(z - b) - h)));
  const k = smooth(0, 0.7, d);
  const w = fbm(x * 0.55 + 3, z * 0.8 + 1, 0, 3) - 0.4; const ridge = 1 - abs(fbm(x * 0.7 + z * 0.5, z * 0.42 - x * 0.2, 4, 3) * 2 - 1);
  return 0.02 + k * (max(0, w) * 0.16 + ridge ** 7 * 0.085);
}

function table() {
  const planks = 5;
  const wood = surface(2048, 5, (u, v) => {
    const k = Math.floor(v * planks); const q = v * planks - k; const s = k * 13.7;
    const warp = fbm(u * 3 + s, v * 5, 1, 3);
    const rings = fbm(u * 1.1 + s, (v * 26 + warp * 3.2), s, 4);
    const line = 0.5 + 0.5 * sin((v * 95 + warp * 24 + rings * 9 + s) * 1.15);
    const pore = noise(u * 95 + s, v * 1500, s) > 0.76 ? 1 : 0; const fine = noise(u * 40, v * 900, s);
    const seam = smooth(0, 0.012, min(q, 1 - q));
    const t = clamp(0.25 + rings * 0.55 + line * 0.16 - 0.12 + (noise(k * 7.3, 2) - 0.5) * 0.35);
    const d = (0.72 + 0.28 * seam) * (1 - pore * 0.24) * (0.92 + fine * 0.14);
    return { c: [lerp(0.36, 0.72, t) * d, lerp(0.235, 0.51, t) * d, lerp(0.14, 0.32, t) * d], h: seam * 1.4 + line * 0.1 + rings * 0.35 - pore * 0.3 + fine * 0.1, r: 0.46 + rings * 0.2 + pore * 0.2 };
  }, [1.6, 1]);
  const top = slab(19, 17, 0.34, 0.12, 0.035); const p = top.attributes.position; const uv = top.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 9.4, (p.getZ(i) + p.getY(i)) / 9.4);
  return mesh(top, Phys({ ...wood, roughness: 0.95, normalScale: new THREE.Vector2(0.7, 0.7), clearcoat: 0.18, clearcoatRoughness: 0.4 }), 0, -0.34, 4.9);
}

// ---------- Textiles ----------
function linen() {
  const N = 48;
  const tex = surface(1024, 5, (u, v) => {
    const [x, y] = [u * N, v * N]; const [i, j] = [Math.floor(x), Math.floor(y)]; const [a, b] = [x - i, y - j];
    const over = (i + j) % 2; const wx = 0.8 + 0.4 * noise(j * 3.1, u * 6, 2); const wy = 0.8 + 0.4 * noise(i * 2.7, v * 6, 8);
    const warp = sqrt(max(0, 1 - ((a - 0.5) * 2.1 / wy) ** 2)); const weft = sqrt(max(0, 1 - ((b - 0.5) * 2.1 / wx) ** 2));
    const A = warp * (over ? 1 : 0.55) * (0.75 + 0.25 * sin(b * PI)); const B = weft * (over ? 0.55 : 1) * (0.75 + 0.25 * sin(a * PI));
    const h = max(A, B); const f = noise(u * 700, v * 700); const tone = (A > B ? noise(i * 1.7, 5) : noise(j * 1.3, 9)) * 0.12;
    const s = (0.5 + 0.5 * h) * (0.94 + 0.08 * f) - tone * 0.7;
    return { c: [0.9 * s, 0.845 * s, 0.755 * s], h: h + f * 0.12, r: 1 };
  }, [1, 1]);
  const mat = Phys({ ...tex, roughness: 1, sheen: 0.35, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xffe9cc), side: THREE.DoubleSide });
  const { x0, x1, z0, z1 } = RUN;
  const g = sheet(420, 200, (u, v) => { const x = lerp(x0, x1, u); const z = lerp(z0, z1, v); return V(x, clothY(x, z), z); }, [(x1 - x0) / 1.15, (z1 - z0) / 1.15]);
  return mesh(g, mat);
}

function cotton(hex) {
  const t = surface(128, 2.2, (u, v) => { const h = abs(sin((u + v) * PI * 3)); const s = 0.8 + h * 0.2; return { c: [s, s, s], h, r: 1 }; });
  return Phys({ map: t.map, normalMap: t.normalMap, color: hex, roughness: 1, sheen: 0.4, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xfff0da) });
}

/** Puntilla tejida: cadeneta, varetas, red de arcos y abanicos con picot. `at(u, v)` lleva el tejido plano a su lugar. */
function crochet(y, length, at, { rows, r = 0.0125 }) {
  const go = (pts, turns, rr = r) => y.ply(pts.map((q) => at(q[0], q[1], q[2] ?? 0)), rr, turns);
  const seg = (a, b, n = 4, arc = 0) => Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), sin(k * PI) * arc]; });
  const chain = (v) => { const n = Math.round(length / 0.022); go(Array.from({ length: n + 1 }, (_, i) => [(i / n) * length, v + sin(i * 2.1) * 0.004, 0.006 + abs(sin(i * 1.05)) * 0.007]), length / 0.085, r * 1.1); };
  let v = 0;
  for (const row of rows) {
    if (row === 'cadena') { chain(v); v += 0.03; }
    if (row === 'varetas') { const n = Math.round(length / 0.062); for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n) * length; go(seg([u, v], [u + 0.01, v + 0.15], 5, 0.012), 1.5); } v += 0.16; chain(v); v += 0.03; }
    if (row === 'filet') { const n = Math.round(length / 0.17); for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n) * length; const w = length / n; const full = (i % 6) < 2; for (let j = 0; j < (full ? 3 : 1); j++) go(seg([u + j * w * 0.32, v], [u + j * w * 0.32, v + 0.15], 4, 0.01), 1.5); } v += 0.16; chain(v); v += 0.03; }
    if (row === 'arcos') { const n = Math.round(length / 0.2); const w = length / n; for (let k = 0; k < 2; k++) { for (let i = 0; i < n; i++) { const u = (i + (k ? 0.5 : 0)) * w; go(Array.from({ length: 11 }, (_, q) => { const s = q / 10; return [u + s * w, v + sin(s * PI) * 0.13, 0.008 + sin(s * PI) * 0.01]; }), 3); } v += 0.115; } }
    if (row === 'abanicos') {
      const n = Math.round(length / 0.46); const w = length / n;
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) * w; const R = w * 0.56; const tips = [];
        for (let j = 0; j <= 10; j++) { const a = lerp(-1.32, 1.32, j / 10); const tip = [u + sin(a) * R, v + cos(a) * R * 0.95]; tips.push([tip[0], tip[1], 0.008]); go(seg([u + sin(a) * 0.035, v], tip, 5, 0.012), 2); }
        go(tips.flatMap((q, j) => (j < 10 ? [q, [lerp(q[0], tips[j + 1][0], 0.5), lerp(q[1], tips[j + 1][1], 0.5), 0.016]] : [q])), 9);
        for (let j = 0; j < 10; j++) { const m = lerp(-1.32, 1.32, (j + 0.5) / 10); const c = [u + sin(m) * (R + 0.022), v + cos(m) * (R + 0.022) * 0.95]; go(Array.from({ length: 9 }, (_, q) => [c[0] + cos(q / 8 * TAU) * 0.021, c[1] + sin(q / 8 * TAU) * 0.021, 0.01]), 2, r * 0.8); }
      }
      v += w * 0.6;
    }
  }
}
function textiles() {
  const g = new THREE.Group(); g.add(linen());
  const lace = new Yarn(); const { x0, x1, z1 } = RUN;
  crochet(lace, x1 - x0, (u, v, h) => { const x = x0 + u; const z = z1 - 0.02 + v; return V(x, lerp(clothY(x, z1), 0.014, smooth(0, 0.35, v)) + h + 0.006, z); }, { rows: ['cadena', 'varetas', 'arcos', 'cadena', 'abanicos'] });
  // Los costados del camino llevan una puntilla más angosta.
  for (const [x, s] of [[x0, -1], [x1, 1]]) crochet(lace, z1 - RUN.z0, (u, v, h) => { const z = s > 0 ? z1 - u : RUN.z0 + u; return V(x + s * (v - 0.02), lerp(clothY(x, z), 0.014, smooth(0, 0.3, v)) + h + 0.006, z); }, { rows: ['cadena', 'varetas', 'abanicos'] });
  g.add(mesh(lace.geometry(), cotton(0xf0e3cb)));
  // Carpetitas redondas.
  const doily = (cx, cz, r0, rows, tint, lift = 0.022) => {
    const y = new Yarn(); let r = r0;
    for (const row of rows) { const L = TAU * r; crochet(y, L, (u, v, h) => { const a = (u / L) * TAU; const q = r + v; const [x, z] = [cx + cos(a) * q, cz + sin(a) * q]; return V(x, clothY(x, z) + 0.008 + lift + h, z); }, { rows: row }); r += { varetas: 0.19, arcos: 0.23, filet: 0.19, cadena: 0.03, abanicos: 0.3 }[row[0]]; }
    g.add(mesh(y.geometry(), cotton(tint)));
  };
  doily(0, 0.1, 1.05, [['varetas'], ['filet'], ['arcos'], ['varetas'], ['filet'], ['arcos'], ['abanicos']], 0xf1e5cf, 0);
  doily(2.5, 0.72, 0.2, [['varetas'], ['arcos'], ['varetas'], ['abanicos']], 0xf4e8d3);
  doily(2.75, -1.45, 0.75, [['varetas'], ['filet'], ['arcos'], ['abanicos']], 0xf4e8d3);
  return g;
}

// ---------- Velas y bronce ----------
const brassTex = () => surface(512, 1.4, (u, v) => { const n = fbm(u * 9, v * 9, 2, 5); const s = noise(u * 220, v * 14, 3); return { c: [1, 1, 1], h: n * 0.6 + s * 0.12, r: 0.5 + n * 0.55 + s * 0.12 }; });
function makeBrass() { const t = brassTex(); return Phys({ color: 0xc79349, metalness: 1, roughness: 0.55, roughnessMap: t.roughnessMap, normalMap: t.normalMap, normalScale: new THREE.Vector2(0.25, 0.25), side: THREE.DoubleSide }); }

function flameGeometry(h) {
  const p = []; for (let i = 0; i <= 26; i++) { const k = i / 26; p.push([max(0.0005, h * 0.2 * sin(PI * k ** 0.62) ** 0.9 * (1 - k * 0.25)), k * h]); }
  return lathe(p, 24);
}
const flameTex = () => paint(16, 256, (c) => { const g = c.createLinearGradient(0, 256, 0, 0); g.addColorStop(0, '#2a3bb0'); g.addColorStop(0.1, '#7a4a3c'); g.addColorStop(0.24, '#ffb04e'); g.addColorStop(0.5, '#ffe3a0'); g.addColorStop(0.78, '#ffc05c'); g.addColorStop(1, '#ff7d1e'); c.fillStyle = g; c.fillRect(0, 0, 16, 256); });

function candle(set, { x, z, y = 0.03, r, h, power, seed, wax }) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  // Borde irregular y pileta de cera derretida.
  const body = sheet(96, 60, (u, v) => {
    const a = u * TAU; const lip = 0.03 * (fbm(cos(a) * 1.6 + seed, sin(a) * 1.6, seed, 3) - 0.5) * 2;
    let q; let yy;
    if (v < 0.06) { q = r * (v / 0.06) * 0.985; yy = 0; } else if (v < 0.62) { const k = (v - 0.06) / 0.56; q = r * (1 + 0.012 * (fbm(cos(a) * 2 + 4, k * 5, sin(a) * 2 + seed) - 0.5)); yy = k * (h + lip); } else if (v < 0.72) { const k = (v - 0.62) / 0.1; q = r * (1 - 0.13 * k); yy = h + lip + sin(k * PI) * 0.018 - k * 0.02; } else { const k = (v - 0.72) / 0.28; q = r * 0.87 * (1 - k); yy = lerp(h + lip - 0.02, h - 0.075, smooth(0, 0.35, k)); }
    return V(cos(a) * q, yy, sin(a) * q);
  });
  g.add(mesh(body, wax));
  const wick = new Yarn().sweep(curve([V(0, h - 0.09, 0), V(0.002, h, 0), V(0.014, h + 0.065, 0.004)], 10), 0.0085, 7).geometry();
  g.add(mesh(wick, Phys({ color: 0x15100d, roughness: 1 })));
  const flame = mesh(flameGeometry(0.3), Phys({ color: 0x000000, emissive: 0xffffff, emissiveMap: set.flameTex, emissiveIntensity: power, roughness: 1, specularIntensity: 0 }), 0.012, h + 0.018, 0.002);
  flame.visibleToShadowRays = false; g.add(flame);
  set.flames.push({ flame, power, seed }); set.group.add(g); return g;
}

// ---------- Cristales ----------
function point(r, h, seed, tip = 1.5) {
  const q = rng(seed); const R = Array.from({ length: 6 }, () => 0.82 + q() * 0.32); const A = Array.from({ length: 6 }, (_, i) => ((i + (q() - 0.5) * 0.35) / 6) * TAU);
  const apex = V((q() - 0.5) * r * 0.45, h, (q() - 0.5) * r * 0.45); const sh = Array.from({ length: 6 }, () => h - r * tip * (0.72 + q() * 0.55));
  const lo = R.map((k, i) => V(cos(A[i]) * k * r * 1.05, 0, sin(A[i]) * k * r * 1.05)); const up = R.map((k, i) => V(cos(A[i]) * k * r, sh[i], sin(A[i]) * k * r));
  const p = []; const tri = (...v) => v.forEach((a) => p.push(a.x, a.y, a.z));
  for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; tri(lo[i], up[i], lo[j]); tri(lo[j], up[i], up[j]); tri(up[i], apex, up[j]); tri(V(), lo[i], lo[j]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); g.computeVertexNormals(); return g;
}
function pebble(r, seed, rough = 0.28, detail = 24) {
  return sheet(detail * 2, detail, (u, v) => { const a = -u * TAU; const b = v * PI; const d = V(sin(b) * cos(a), cos(b), sin(b) * sin(a)); const k = 1 + rough * (fbm(d.x * 1.5 + seed, d.y * 1.5, d.z * 1.5 + seed, 3) - 0.5) * 2; return V(d.x * r * k, d.y * r * k * 0.74, d.z * r * k * 0.92); });
}
const gem = (hex, dist, o = {}) => Phys({ color: 0xffffff, transmission: 1, ior: 1.54, roughness: 0.03, attenuationColor: new THREE.Color(hex), attenuationDistance: dist, thickness: 1, ...o });

function crystals(set, brass) {
  const g = new THREE.Group(); g.position.set(2.75, 0.06, -1.45);
  const violet = gem(0xb768d6, 0.3); const rose = gem(0xf09fb0, 0.34, { roughness: 0.16 }); const clear = gem(0xf3efff, 3); const milky = gem(0xffe6ea, 0.8, { roughness: 0.24 });
  // Bandeja calada de bronce.
  g.add(mesh(lathe([[0, 0], [0.98, 0], [1.02, 0.015], [1.02, 0.035], [0.97, 0.04], [0, 0.04]]), brass));
  const rim = new Yarn(); for (const y of [0.05, 0.2]) rim.sweep(Array.from({ length: 97 }, (_, i) => V(cos((i / 96) * TAU) * 1.0, y, sin((i / 96) * TAU) * 1.0)), 0.016, 8);
  for (let i = 0; i < 44; i++) { const a0 = (i / 44) * TAU; rim.sweep(Array.from({ length: 13 }, (_, k) => { const a = a0 + (sin((k / 12) * TAU) * 0.5 + 0.0) * (TAU / 44); return V(cos(a), 0.05 + (k / 12) * 0.15, sin(a)); }), 0.008, 6).sweep(Array.from({ length: 13 }, (_, k) => { const a = a0 - (sin((k / 12) * TAU) * 0.5) * (TAU / 44); return V(cos(a), 0.05 + (k / 12) * 0.15, sin(a)); }), 0.008, 6); }
  g.add(mesh(rim.geometry(), brass));
  // Geoda de amatista: roca por fuera, puntas apretadas por dentro.
  const H = (d) => (d < 1 ? 0.56 * sqrt(1 - d * d) - 0.27 * Math.exp(-((d / 0.42) ** 2)) : 0);
  const R = 0.62; const at = (a, d) => { const k = 1 + 0.16 * (fbm(cos(a) * 1.7, sin(a) * 1.7, 3) - 0.5); return V(cos(a) * d * R * k, H(d), sin(a) * d * R * k * 0.8); };
  const geode = new THREE.Group(); geode.position.set(-0.12, 0.05, -0.12); geode.rotation.x = 0.24;
  const rock = surface(512, 5, (u, v) => { const n = fbm(u * 14, v * 14, 6, 5); return { c: [0.3 + n * 0.22, 0.25 + n * 0.17, 0.28 + n * 0.18], h: n, r: 1 }; }, [3, 2]);
  geode.add(mesh(sheet(90, 34, (u, v) => { const p = at(-u * TAU, v * 0.999); const n = 0.03 * (fbm(p.x * 9, p.y * 9, p.z * 9) - 0.5); return V(p.x * (1.03 + n), p.y - 0.03 + n, p.z * (1.03 + n)); }), Phys({ ...rock, color: 0x8a63a8, roughness: 1 })));
  const q = rng(77); const pts = [];
  for (let i = 0; i < 560; i++) {
    const a = q() * TAU; const d = sqrt(q()) * 0.93; const p = at(a, d); const e = 0.02;
    const du = at(a, d + e).sub(p); const dv = at(a + e, max(0.02, d)).sub(p); const n = V().crossVectors(dv, du).normalize(); if (n.y < 0) n.negate();
    n.add(V(q() - 0.5, q() - 0.3, q() - 0.5).multiplyScalar(0.55)).normalize();
    const s = (0.026 + q() ** 2 * 0.052) * (0.7 + d * 0.5);
    const c = point(s, s * (2.3 + q() * 1.5), i + 5, 1.15); c.rotateY(q() * 6); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n)); c.translate(p.x - n.x * s, p.y - n.y * s, p.z - n.z * s); pts.push(c);
  }
  geode.add(mesh(merge(pts), Phys({ color: 0x9c62d6, transmission: 0.55, ior: 1.54, roughness: 0.04, attenuationColor: new THREE.Color(0xb98be6), attenuationDistance: 0.6, clearcoat: 1, clearcoatRoughness: 0.03 })));
  g.add(geode);
  // Torres y piedras.
  for (const [m, r, h, x, z, s] of [[rose, 0.135, 0.98, 0.52, -0.5, 1], [clear, 0.12, 1.24, 0.86, -0.12, 2], [violet, 0.105, 0.72, 0.66, 0.22, 3], [milky, 0.1, 0.74, -0.72, -0.5, 4]]) { const t = mesh(point(r, h, s * 31), m, x, 0.042, z); t.rotation.y = s; g.add(t); }
  for (const [m, r, x, z, s] of [[rose, 0.12, -0.55, 0.52, 2], [violet, 0.095, -0.24, 0.68, 5], [clear, 0.1, 0.06, 0.72, 8], [milky, 0.115, 0.34, 0.6, 11], [violet, 0.07, -0.76, 0.24, 14]]) { const t = mesh(pebble(r, s, 0.34), m, x, 0.04 + r * 0.7, z); t.rotation.y = s; g.add(t); }
  set.group.add(g);
  // Piedras sueltas sobre el mantel.
  for (const [m, r, x, z, s] of [[rose, 0.15, 1.62, 1.62, 21], [violet, 0.1, 1.28, 1.72, 24], [clear, 0.085, -1.62, 1.72, 27], [rose, 0.1, -3.2, 1.55, 31]]) set.group.add(mesh(pebble(r, s, 0.34), m, x, clothY(x, z) + r * 0.7, z));
  const laid = mesh(point(0.09, 0.62, 91), clear, 3.05, clothY(3.1, 1.6) + 0.075, 1.72); laid.rotation.set(0, 0.5, -PI / 2 + 0.03); set.group.add(laid);
  // Bola de cristal.
  set.group.add(mesh(lathe([[0, 0], [0.24, 0], [0.25, 0.03], [0.16, 0.06], [0.07, 0.1], [0.06, 0.2], [0.1, 0.24], [0.17, 0.27], [0.19, 0.31], [0.15, 0.29], [0, 0.25]]), brass, -1.95, 0.03, -1.55), mesh(new THREE.SphereGeometry(0.36, 96, 64), gem(0xffffff, 20, { roughness: 0, ior: 1.5 }), -1.95, 0.62, -1.55));
}

// ---------- Flores ----------
function lavender(n, seed, place) {
  const q = rng(seed); const stems = new Yarn(); const buds = []; const unit = new THREE.IcosahedronGeometry(1, 1);
  for (let i = 0; i < n; i++) {
    const pts = place(i, q); stems.sweep(pts, 0.0085, 5); const c = new THREE.CatmullRomCurve3(pts);
    for (let k = 0; k < 13; k++) { const t = 0.68 + (k / 13) * 0.32; const p = c.getPoint(t); const d = c.getTangent(t); for (let j = 0; j < 6; j++) { const a = (j / 6) * TAU + k * 0.5; const s = V().crossVectors(d, abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)).normalize().applyAxisAngle(d, a); const l = 0.024 * (1.15 - (k / 13) * 0.6) * (0.8 + q() * 0.5); const b = unit.clone(); b.scale(l * 0.62, l * 1.35, l * 0.62); b.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), s.clone().multiplyScalar(0.7).add(d).normalize())); b.translate(p.x + s.x * l, p.y + s.y * l, p.z + s.z * l); buds.push(b); } }
  }
  const g = new THREE.Group(); g.add(mesh(stems.geometry(), Phys({ color: 0x6d7a55, roughness: 0.9 })), mesh(merge(buds), Phys({ color: 0x9c709c, roughness: 0.85, sheen: 0.5, sheenColor: new THREE.Color(0xe0b9e8) }))); return g;
}
function rose(r, seed) {
  const q = rng(seed); const list = [];
  for (let i = 0; i < 34; i++) {
    const k = i / 33; const a0 = i * 2.4; const R = r * (0.12 + 0.88 * k ** 0.8); const H = r * (1.0 - k * 0.42); const w = 1.1 + k * 0.35; const curl = 0.12 + k * 0.55; const s = q() * 9;
    list.push(sheet(9, 8, (u, v) => { const a = a0 + (u - 0.5) * w * 1.75; const e = 1 - (abs(u - 0.5) * 2) ** 3 * 0.35; const f = v * e; const rr = R * (0.25 + 0.75 * f ** 0.7) + r * curl * max(0, f - 0.62) ** 1.5 * 1.7 + r * 0.05 * (noise(u * 4 + s, v * 3) - 0.5); return V(cos(a) * rr, -r * 0.35 + H * f ** 0.85 - r * curl * max(0, f - 0.75) * 0.9, sin(a) * rr); }));
  }
  return merge(list);
}
function bouquet(set, x, z, seed, glass) {
  const q = rng(seed); const g = new THREE.Group(); g.position.set(x, 0.02, z);
  const ribs = sheet(160, 40, (u, v) => { const a = -u * TAU; const y = v * 1.35; const R = 0.34 + 0.1 * sin(v * 2.6) - 0.13 * smooth(0.55, 0.85, v) + 0.16 * smooth(0.85, 1, v); const k = R * (1 + 0.018 * cos(a * 20)); return V(cos(a) * k, y, sin(a) * k); });
  g.add(mesh(ribs, glass));
  g.add(lavender(20, seed, (i) => { const a = q() * TAU; const s = 0.35 + q() * 0.75; return curve([V(cos(a) * -0.12, 0.08, sin(a) * -0.12), V(cos(a) * 0.1, 1.3, sin(a) * 0.1), V(cos(a) * s * 0.6, 2.0 + q() * 0.4, sin(a) * s * 0.5), V(cos(a) * s, 2.5 + q() * 0.9, sin(a) * s * 0.8)], 14); }));
  const leaves = []; const twig = new Yarn();
  for (let i = 0; i < 11; i++) { const a = q() * TAU; const s = 0.8 + q() * 0.8; const pts = curve([V(0, 0.1, 0), V(cos(a) * 0.12, 1.3, sin(a) * 0.12), V(cos(a) * s * 0.6, 1.9, sin(a) * s * 0.5), V(cos(a) * s * 1.15, 2.1 + q() * 0.8, sin(a) * s * 0.9)], 20); twig.sweep(pts, 0.011, 5); for (let k = 8; k < 20; k++) for (const e of [1, -1]) { const p = pts[k]; const l = 0.17 * (1.2 - (k - 8) / 24); const leaf = sheet(6, 6, (u, v) => { const b = v * PI; return V((u - 0.5) * sin(b) * l * 0.95, -cos(v * PI) * l * 0.5 + l * 0.5, (u - 0.5) ** 2 * l * 0.5); }); leaf.rotateX(0.4 + q() * 0.8); leaf.rotateZ(e * (0.8 + q() * 0.6)); leaf.rotateY(q() * 6); leaf.translate(p.x, p.y, p.z); leaves.push(leaf); } }
  g.add(mesh(twig.geometry(), Phys({ color: 0x5c5a3c, roughness: 0.9 })), mesh(merge(leaves), Phys({ color: 0x6f8a70, roughness: 0.6, side: THREE.DoubleSide })));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + seed; const m = mesh(rose(0.27 + q() * 0.08, seed + i), Phys({ color: i % 3 === 1 ? 0xe3a9b4 : 0xf2e6da, roughness: 0.75, sheen: 0.4, sheenColor: new THREE.Color(0xffe8e8), side: THREE.DoubleSide }), cos(a) * 0.43, 1.62 + (i % 2) * 0.25, sin(a) * 0.4 + 0.12); m.rotation.set(sin(a) * 0.75 + 0.35, q() * 6, -cos(a) * 0.75); g.add(m); }
  set.group.add(g);
}

// ---------- Pared ----------
function wall(set, brass) {
  const t = surface(1024, 2.4, (u, v) => { const n = fbm(u * 6, v * 6, 1, 5); const m = fbm(u * 40, v * 40, 4, 3); return { c: [0.72 + n * 0.12, 0.655 + n * 0.11, 0.6 + n * 0.1], h: n * 1.4 + m * 0.35, r: 1 }; }, [3, 2]);
  set.group.add(mesh(new THREE.PlaneGeometry(34, 18), Phys({ ...t, color: 0x7d7690, roughness: 1 }), 0, 4, -4.4));
  // Fases de la luna en bronce, colgadas de una rama.
  const g = new THREE.Group(); g.position.set(0.5, 3.3, -4.22);
  const twig = new Yarn().sweep(curve([V(-2.5, 0.62, 0), V(-1.2, 0.72, 0.03), V(0.2, 0.68, -0.02), V(1.4, 0.78, 0.02), V(2.6, 0.66, 0)], 40), (k) => 0.045 - k * 0.02, 9); g.add(mesh(twig.geometry(), Phys({ color: 0x6b4a34, roughness: 0.95 })));
  const thread = new Yarn(); const beads = [];
  const moon = (r, phase) => { if (!phase) return new THREE.CylinderGeometry(r, r, 0.03, 64).rotateX(PI / 2); const s = new THREE.Shape(); s.absarc(0, 0, r, 0.95, TAU - 0.95, false); const e = V(cos(0.95) * r, sin(0.95) * r); s.absarc(r * 0.62, 0, hypot(e.x - r * 0.62, e.y), -Math.atan2(e.y, e.x - r * 0.62), Math.atan2(e.y, e.x - r * 0.62), true); const x = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 3, curveSegments: 40 }); if (phase < 0) x.rotateY(PI); return x; };
  [[-2.0, 0.34, 1], [-1.02, 0.36, 1], [0, 0.42, 0], [1.02, 0.36, -1], [2.0, 0.34, -1]].forEach(([x, r, ph], i) => {
    const y = -0.12 * (2 - abs(i - 2)); g.add(mesh(moon(r, ph), brass, x, y, 0));
    thread.sweep([V(x, 0.7, 0), V(x, y + r * 0.9, 0)], 0.006, 5).sweep([V(x, y - r * 0.9, 0), V(x, y - r - 0.75, 0)], 0.005, 5);
    for (let k = 0; k < 6; k++) { const b = new THREE.SphereGeometry(k === 5 ? 0.045 : 0.022, 14, 10); b.translate(x, y - r - 0.12 - k * 0.12, 0); beads.push(b); }
  });
  g.add(mesh(thread.geometry(), brass), mesh(merge(beads), brass)); set.group.add(g);
  // Lucecitas cálidas.
  const bulbs = []; const wire = new Yarn(); const line = curve([V(-9, 4.6, -4.1), V(-6, 3.9, -4.15), V(-3.2, 4.75, -4.15), V(0.4, 5.05, -4.15), V(4.2, 4.3, -4.15), V(7, 4.75, -4.1), V(9.5, 3.9, -4.1)], 110); wire.sweep(line, 0.008, 4);
  line.forEach((p, i) => { if (i % 4 === 1) { const b = new THREE.SphereGeometry(0.034, 8, 6); b.translate(p.x, p.y - 0.045, p.z); bulbs.push(b); } });
  set.group.add(mesh(wire.geometry(), Phys({ color: 0x3a2b20, roughness: 0.8 })), mesh(merge(bulbs), Phys({ color: 0, emissive: 0xffa552, emissiveIntensity: 26 })));
}

// ---------- Dispositivos ----------
function laptop(set) {
  const g = new THREE.Group(); g.position.y = 0.045; g.rotation.y = 0.05;
  const grit = surface(256, 0.5, (u, v) => { const n = noise(u * 256, v * 256); return { c: [1, 1, 1], h: n, r: 0.9 + n * 0.1 }; }, [8, 8]);
  const alu = Phys({ color: 0x9a9aa2, metalness: 1, roughness: 0.38, normalMap: grit.normalMap, normalScale: new THREE.Vector2(0.12, 0.12) });
  const black = Phys({ color: 0x08080a, roughness: 0.55 }); const glass = Phys({ color: 0x020203, roughness: 0.045, ior: 1.5 });
  const [W, D] = [3.12, 2.21];
  g.add(mesh(slab(W, D, 0.105, 0.115, 0.02), alu, 0, 0.012, 0)); for (const [x, z] of [[-1.3, -0.9], [1.3, -0.9], [-1.3, 0.9], [1.3, 0.9]]) g.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.014, 32), black, x, 0.006, z));
  const top = 0.117; const flat = (geo, mat, x, y, z) => { const m = mesh(geo, mat, x, y, z); m.rotation.x = -PI / 2; g.add(m); return m; };
  const KW = 2.72; flat(roundPlane(KW + 0.05, 1.12, 0.05), black, 0, top + 0.0012, -0.4);
  const key = Phys({ color: 0x111114, roughness: 0.6 }); const caps = []; const labels = [];
  const row = (z, d, widths, names) => { const total = widths.reduce((a, b) => a + b); let x = -KW / 2; widths.forEach((w, i) => { const k = (w / total) * KW; const c = slab(k - 0.026, d - 0.026, 0.016, 0.018, 0.004); c.translate(x + k / 2, top + 0.002, z); caps.push(c); labels.push([x + k / 2, z, names[i] ?? '']); x += k; }); };
  const P = 0.196; const z0 = -0.86;
  row(z0 + 0.01, 0.13, Array(14).fill(1), ['esc', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12', '']);
  row(z0 + P * 0.86, P, [...Array(13).fill(1), 1.5], ['º', ...'1234567890', "'", '¡', '⌫']); row(z0 + P * 1.86, P, [1.5, ...Array(13).fill(1)], ['⇥', ...'QWERTYUIOP', '`', '+', '↵']); row(z0 + P * 2.86, P, [1.78, ...Array(11).fill(1), 1.72], ['⇪', ...'ASDFGHJKLÑ', '´', '↵']); row(z0 + P * 3.86, P, [2.25, ...Array(10).fill(1), 2.25], ['⇧', ...'ZXCVBNM,.-', '⇧']); row(z0 + P * 4.86, P, [1, 1, 1, 1.25, 5, 1.25, 1, 1, 1, 1], ['fn', '⌃', '⌥', '⌘', '', '⌘', '⌥', '◀', '▼', '▶']);
  g.add(mesh(merge(caps), key));
  const legend = paint(2720, 1200, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#e8e8f0'; c.textAlign = 'center'; c.textBaseline = 'middle'; labels.forEach(([x, z, s]) => { c.font = `400 ${s.length > 1 ? 34 : 62}px Helvetica Neue`; c.fillText(s, (x + KW / 2) * 1000, (z + 1.0) * 1000); }); });
  const keys = new THREE.Group(); keys.position.set(0, top + 0.0192, -0.4); keys.rotation.x = -PI / 2; g.add(keys);
  flat(roundPlane(1.36, 0.84, 0.045), black, 0, top + 0.0006, 0.645); flat(roundPlane(1.35, 0.83, 0.042), Phys({ color: 0x9c9ca4, metalness: 0.9, roughness: 0.3 }), 0, top + 0.0012, 0.645);
  const dots = []; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) for (let j = 0; j < 44; j++) { const d = new THREE.CircleGeometry(0.0055, 6); d.rotateX(-PI / 2); d.translate(s * (1.42 + i * 0.0165), top + 0.0008, -0.9 + j * 0.0225); dots.push(d); } g.add(mesh(merge(dots), black));
  g.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.5, 24).rotateZ(PI / 2), black, 0, 0.105, -1.075));
  const lid = new THREE.Group(); lid.position.set(0, 0.112, -1.075); lid.rotation.x = -0.3;
  const back = slab(W, 2.03, 0.045, 0.115, 0.014); back.rotateX(PI / 2); lid.add(mesh(back, alu, 0, 1.03, -0.045));
  lid.add(mesh(roundPlane(W - 0.035, 1.995, 0.1), glass, 0, 1.03, 0.0008));
  const scr = new THREE.Group(); scr.position.set(0, 1.05, 0.002); lid.add(scr); g.add(lid);
  const light = new THREE.RectAreaLight(0xffffff, 1, 2.98, 1.8625); light.position.set(0, 0, 0.004); light.rotation.y = PI; light.visibleToCameraRays = false; scr.add(light);
  set.group.add(g); set.keys = { anchor: keys, map: legend, w: KW, h: 1.2 }; set.compu = { anchor: scr, light, w: 2.98, h: 1.8625, r: 0.055 };
}
function phone(set) {
  const holder = new THREE.Group(); holder.position.set(2.5, 0.062, 0.75); holder.rotation.y = -0.2; const [w, h, r] = [0.78, 1.63, 0.125];
  const ph = new THREE.Group(); ph.position.set(0, 1.005, -0.01); ph.rotation.x = -0.2;
  const ti = Phys({ color: 0x8d8780, metalness: 1, roughness: 0.32 });
  const body = new THREE.ExtrudeGeometry(roundRect(w - 0.022, h - 0.022, r - 0.011), { depth: 0.058, bevelEnabled: true, bevelSize: 0.011, bevelThickness: 0.011, bevelSegments: 6, curveSegments: 32 }); ph.add(mesh(body, ti, 0, 0, -0.07));
  ph.add(mesh(roundPlane(w - 0.012, h - 0.012, r - 0.006), Phys({ color: 0x020203, roughness: 0.035, ior: 1.5 }), 0, 0, 0.0006));
  for (const [x, y, l] of [[1, 0.24, 0.2], [-1, 0.3, 0.12], [-1, 0.14, 0.12], [-1, 0.46, 0.07]]) { const b = slab(0.026, l, 0.012, 0.01, 0.003); b.rotateX(PI / 2); b.rotateY(x * PI / 2); ph.add(mesh(b, ti, x * (w / 2 - 0.002), y, -0.035)); }
  const scr = new THREE.Group(); scr.position.z = 0.0016; ph.add(scr); const H = 0.734 * (844 / 390);
  const light = new THREE.RectAreaLight(0xffffff, 1, 0.734, H); light.position.set(0, 0, 0.003); light.rotation.y = PI; light.visibleToCameraRays = false; scr.add(light); holder.add(ph);
  // Base de nogal con ranura.
  const nut = surface(512, 3, (u, v) => { const g = fbm(u * 3, v * 40 + fbm(u * 4, v * 4) * 6, 2, 4); return { c: [0.3 + g * 0.22, 0.17 + g * 0.15, 0.1 + g * 0.1], h: g, r: 0.5 + g * 0.25 }; }, [0.8, 0.8]); const wood = Phys({ ...nut, roughness: 1 });
  const base = slab(0.92, 0.6, 0.12, 0.07, 0.018); holder.add(mesh(base, wood, 0, 0, 0.02)); const rail = slab(0.92, 0.075, 0.075, 0.03, 0.012); holder.add(mesh(rail, wood, 0, 0.112, 0.255)); const rest = slab(0.5, 0.95, 0.07, 0.06, 0.016); rest.rotateX(PI / 2 - 0.2); holder.add(mesh(rest, wood, 0, 0.58, -0.19));
  set.group.add(holder); set.celu = { anchor: scr, light, w: 0.734, h: H, r: 0.1 };
}

async function deck(set) {
  const back = await photo(pub('carta-dorso')); const faces = await Promise.all(['guia', 'amor', 'crecimiento'].map((n) => photo(pub(n))));
  const paper = Phys({ color: 0xe6d8bd, roughness: 0.85 }); const gilt = Phys({ color: 0xc9a05a, metalness: 0.75, roughness: 0.45 });
  const print = (map) => Phys({ map, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.35 }); const dorso = print(back); const [w, h] = [0.66, 1.13];
  const card = (mat, x, y, z, ry, edge = paper, tilt = 0) => { const c = new THREE.Group(); c.add(mesh(slab(w, h, 0.0072, 0.035, 0.0018), edge)); const f = mesh(roundPlane(w - 0.006, h - 0.006, 0.034), mat, 0, 0.0076, 0); f.rotation.x = -PI / 2; c.add(f); c.position.set(x, y, z); c.rotation.set(tilt, ry, 0, 'YXZ'); set.group.add(c); };
  const q = rng(4); for (let i = 0; i < 44; i++) card(dorso, -2.95 + (q() - 0.5) * 0.012, 0.05 + i * 0.0078, 1.5 + (q() - 0.5) * 0.012, 0.34 + (q() - 0.5) * 0.03, gilt);
  faces.forEach((m, i) => card(print(m), -0.62 + i * 0.5, 0.075 + i * 0.011, 2.02 + abs(i - 1) * 0.06, 0.24 - i * 0.24, paper, 0.006));
}

export async function buildSet() {
  const set = { group: new THREE.Group(), flames: [], flameTex: flameTex() };
  const brass = makeBrass(); const glass = Phys({ color: 0xffffff, transmission: 1, roughness: 0.02, ior: 1.45, thickness: 0, side: THREE.DoubleSide });
  // La cera deja pasar la luz de la llama: brilla arriba y se apaga hacia la base.
  const glow = paint(8, 256, (c) => { const g = c.createLinearGradient(0, 256, 0, 0); g.addColorStop(0, '#000'); g.addColorStop(0.2, '#1c0a03'); g.addColorStop(0.45, '#6b2c0d'); g.addColorStop(0.62, '#e88a3c'); g.addColorStop(0.72, '#ffc47a'); g.addColorStop(1, '#ffdca4'); c.fillStyle = g; c.fillRect(0, 0, 8, 256); });
  const wax = Phys({ color: 0xf6e6cc, roughness: 0.42, specularIntensity: 0.6, emissive: 0xffffff, emissiveMap: glow, emissiveIntensity: 0.85 });
  set.group.add(table(), textiles()); wall(set, brass); laptop(set); phone(set); crystals(set, brass); await deck(set);
  // Velas: una alta sobre pie de bronce, una en vaso, y varias bajas.
  set.group.add(mesh(lathe([[0, 0], [0.4, 0], [0.42, 0.02], [0.4, 0.05], [0.2, 0.08], [0.09, 0.14], [0.07, 0.3], [0.1, 0.36], [0.3, 0.41], [0.46, 0.43], [0.47, 0.47], [0.44, 0.46], [0, 0.45]]), brass, -2.95, 0.03, -1.15));
  candle(set, { x: -2.95, z: -1.15, y: 0.485, r: 0.33, h: 1.25, power: 95, seed: 1, wax });
  candle(set, { x: -3.75, z: -0.45, r: 0.27, h: 0.72, power: 85, seed: 5, wax });
  set.group.add(mesh(lathe([[0, 0], [0.36, 0], [0.42, 0.04], [0.41, 0.06], [0.35, 0.03], [0, 0.02]]), brass, -3.75, 0.02, -0.45));
  candle(set, { x: 4.25, z: -0.35, y: 0.09, r: 0.36, h: 0.62, power: 90, seed: 9, wax });
  set.group.add(mesh(lathe([[0, 0.03], [0.41, 0.03], [0.415, 0.05], [0.415, 1.05], [0.405, 1.06], [0.395, 1.05], [0.395, 0.055], [0, 0.055]]), Phys({ color: 0xffffff, transmission: 1, roughness: 0.02, ior: 1.45 }), 4.25, 0.03, -0.35), mesh(lathe([[0, 0], [0.56, 0], [0.6, 0.03], [0.58, 0.04], [0, 0.022]]), brass, 4.25, 0.022, -0.35));
  candle(set, { x: 1.35, z: -1.85, r: 0.2, h: 0.42, power: 70, seed: 13, wax });
  // Cuenco de bronce con lavanda seca y ramitas sobre el mantel.
  set.group.add(mesh(lathe([[0, 0], [0.16, 0], [0.18, 0.02], [0.32, 0.11], [0.4, 0.25], [0.41, 0.27], [0.385, 0.255], [0.3, 0.13], [0.14, 0.045], [0, 0.035]]), brass, 3.75, 0.03, 1.0));
  set.group.add(lavender(26, 8, (i, q) => { const a = q() * TAU; const c = V(3.75 + (q() - 0.5) * 0.2, 0.17 + q() * 0.09, 1.0 + (q() - 0.5) * 0.2); const d = V(cos(a) * 0.2, (q() - 0.4) * 0.06, sin(a) * 0.2); return curve([c.clone().sub(d), c, c.clone().add(d)], 6); }));
  set.group.add(lavender(9, 15, (i, q) => { const y = 0.05 + i * 0.006; const o = (q() - 0.5) * 0.28; return curve([V(1.55 + o * 0.3, y, 2.35 + o * 0.4), V(2.3, y + 0.015, 2.12 + o * 0.35), V(3.15 + q() * 0.25, y + 0.01, 1.98 + o)], 14); }));
  bouquet(set, -4.35, -1.75, 3, glass); bouquet(set, 5.0, -2.0, 8, glass);
  return set;
}
