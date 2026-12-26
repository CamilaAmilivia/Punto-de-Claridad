// Cartas ilustradas por código, con técnica de grabado: tinta, tramas, dorado y papel envejecido.
import { rng, star } from './cards.js';

export const W = 900;
export const H = 1540;
const TAU = Math.PI * 2;
const INK = '#150b1b';
const { sin, cos, PI, max, min, hypot, atan2, abs } = Math;
const lerp = (a, b, k) => a + (b - a) * k;

const layer = (fn) => {
  const cv = new OffscreenCanvas(W, H);
  const c = cv.getContext('2d');
  c.lineCap = c.lineJoin = 'round';
  fn(c);
  return cv;
};
const lin = (c, x0, y0, x1, y1, ...stops) => {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  return g;
};
const rad = (c, x, y, r, ...stops) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  return g;
};
const gold = (c, x0, y0, x1, y1) => lin(c, x0, y0, x1, y1, '#8a5a22', '#f7dc97', '#c78f3d', '#fff0bd', '#a8702b');
const ink = (c, path, fill, lw = 4) => {
  c.fillStyle = fill;
  c.fill(path);
  c.strokeStyle = INK;
  c.lineWidth = lw;
  c.stroke(path);
};
const glow = (c, x, y, r, color, alpha = 1) => {
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = alpha;
  c.fillStyle = rad(c, x, y, r, color, 'rgba(0,0,0,0)');
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
};
const sparkle = (c, x, y, r, alpha = 1) => {
  glow(c, x, y, r * 1.5, 'rgba(255,214,140,.5)', alpha);
  c.save();
  c.globalAlpha = alpha;
  c.fillStyle = '#fff1c9';
  star(c, x, y, r, 4, 0.1);
  c.fill();
  c.restore();
};
// Trama de líneas dentro de una forma: el recurso que da aspecto de grabado.
const hatch = (c, path, angle, gap, color, lw = 1.5, bend = 0) => {
  c.save();
  c.clip(path);
  c.translate(W / 2, H / 2);
  c.rotate(angle);
  c.strokeStyle = color;
  c.lineWidth = lw;
  for (let y = -H; y < H; y += gap) {
    c.beginPath();
    c.moveTo(-H, y);
    c.quadraticCurveTo(0, y + bend, H, y);
    c.stroke();
  }
  c.restore();
};
const rays = (c, x, y, r0, r1, n, color, lw = 2) => {
  c.strokeStyle = color;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    c.lineWidth = i % 2 ? lw * 0.6 : lw;
    const R = r0 + (r1 - r0) * (i % 4 === 0 ? 1 : i % 2 ? 0.55 : 0.78);
    c.beginPath();
    c.moveTo(x + cos(a) * r0, y + sin(a) * r0);
    c.lineTo(x + cos(a) * R, y + sin(a) * R);
    c.stroke();
  }
};
const stars = (c, r, n, y1) => {
  for (let i = 0; i < n; i++) {
    const x = 80 + r() * 740;
    const y = 90 + r() * (y1 - 90);
    c.globalAlpha = 0.35 + r() * 0.6;
    c.fillStyle = r() > 0.6 ? '#ffe3a6' : '#e9dcff';
    if (r() > 0.88) star(c, x, y, 7 + r() * 9, 4, 0.14);
    else { c.beginPath(); c.arc(x, y, 0.8 + r() * 1.7, 0, TAU); }
    c.fill();
  }
  c.globalAlpha = 1;
};

function leaf(c, x, y, a, l, w, c1, c2) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  const p = new Path2D(`M0 0C${l * 0.2} ${-w} ${l * 0.65} ${-w * 0.95} ${l} 0C${l * 0.65} ${w * 0.8} ${l * 0.25} ${w * 0.85} 0 0Z`);
  ink(c, p, lin(c, 0, -w, l * 0.4, w, c2, c1), 2.6);
  c.save();
  c.clip(p);
  c.fillStyle = 'rgba(10,4,20,.3)';
  c.fillRect(0, 0, l, w);
  c.restore();
  c.clip(p);
  c.strokeStyle = c2;
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(l * 0.92, 0);
  for (let i = 1; i < 6; i++) {
    const k = i / 6.5;
    const s = w * 0.62 * sin(PI * k);
    c.moveTo(l * k, 0); c.lineTo(l * (k + 0.13), -s);
    c.moveTo(l * k, 0); c.lineTo(l * (k + 0.13), s);
  }
  c.stroke();
  c.restore();
}

function flower(c, x, y, r, rot, [deep, mid, light], petals = 5) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  for (const [k, off] of [[1, 0], [0.62, PI / petals]]) {
    for (let i = 0; i < petals; i++) {
      c.save();
      c.rotate(off + (i / petals) * TAU);
      const R = r * k;
      const p = new Path2D(`M0 0C${R * 0.15} ${-R * 0.62} ${R * 0.78} ${-R * 0.68} ${R * 0.97} ${-R * 0.2}Q${R * 0.88} 0 ${R} ${R * 0.17}C${R * 0.8} ${R * 0.66} ${R * 0.18} ${R * 0.6} 0 0Z`);
      ink(c, p, lin(c, 0, 0, R, 0, deep, mid, light), max(1.8, r * 0.04));
      c.strokeStyle = deep;
      c.globalAlpha = 0.65;
      c.lineWidth = max(0.9, r * 0.016);
      for (let j = -2; j <= 2; j++) {
        c.beginPath();
        c.moveTo(R * 0.18, 0);
        c.quadraticCurveTo(R * 0.5, j * R * 0.13, R * (0.86 - abs(j) * 0.05), j * R * 0.19);
        c.stroke();
      }
      c.restore();
    }
  }
  c.fillStyle = INK;
  c.beginPath(); c.arc(0, 0, r * 0.2, 0, TAU); c.fill();
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4;
    const q = r * 0.05 * Math.sqrt(i) * 1.35;
    c.fillStyle = i % 3 ? '#f2c764' : '#fff0c0';
    c.beginPath(); c.arc(cos(a) * q, sin(a) * q, r * 0.036, 0, TAU); c.fill();
  }
  c.restore();
}

// Curva suave por puntos; devuelve muestras con posición y tangente.
function curve(pts, n = 60) {
  const out = [];
  const P = (i) => pts[max(0, min(pts.length - 1, i))];
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * (pts.length - 1);
    const k = min(pts.length - 2, Math.floor(u));
    const t = u - k;
    const q = [0, 1].map((d) => 0.5 * (2 * P(k)[d] + (P(k + 1)[d] - P(k - 1)[d]) * t + (2 * P(k - 1)[d] - 5 * P(k)[d] + 4 * P(k + 1)[d] - P(k + 2)[d]) * t * t + (3 * P(k)[d] - P(k - 1)[d] - 3 * P(k + 1)[d] + P(k + 2)[d]) * t ** 3));
    out.push(q);
  }
  return out.map(([x, y], i) => {
    const a = out[max(0, i - 1)];
    const b = out[min(n, i + 1)];
    return { x, y, a: atan2(b[1] - a[1], b[0] - a[0]), k: i / n };
  });
}
const trace = (c, s) => { c.beginPath(); s.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); };

function vine(c, pts, { seed, leaves = 14, size = 62, green = ['#2c3d33', '#8fa577'], blooms = [] }) {
  const r = rng(seed);
  const s = curve(pts, 90);
  trace(c, s); c.strokeStyle = INK; c.lineWidth = 11; c.stroke();
  c.strokeStyle = green[0]; c.lineWidth = 6; c.stroke();
  c.strokeStyle = green[1]; c.lineWidth = 1.6; c.stroke();
  for (let i = 0; i < leaves; i++) {
    const p = s[Math.round(((i + 0.6) / leaves) * 88)];
    const l = size * (0.75 + r() * 0.5);
    leaf(c, p.x, p.y, p.a + (i % 2 ? 1 : -1) * (0.7 + r() * 0.45), l, l * 0.27, green[0], green[1]);
  }
  blooms.forEach(([k, size2, colors, petals]) => { const p = s[Math.round(k * 90)]; flower(c, p.x, p.y, size2, r() * 6, colors, petals); });
}

// Forma orgánica: círculos de radio variable a lo largo de una curva.
function tube(c, pts, r0, r1, fill, grow = 0) {
  c.fillStyle = fill;
  curve(pts, 80).forEach((p) => { c.beginPath(); c.arc(p.x, p.y, lerp(r0, r1, p.k) + grow, 0, TAU); c.fill(); });
}

function cloud(c, x, y, w, h, seed, [dark, mid, light]) {
  const r = rng(seed);
  const puffs = Array.from({ length: 26 }, (_, i) => {
    const k = min(0.98, max(0.02, ((i * 0.618) % 1)));
    const e = sin(k * PI) ** 0.8;
    return [x + (k - 0.5) * w, y - e * h * (1.25 - (i / 26) * 1.25), (0.2 + 0.3 * e + r() * 0.16) * h];
  });
  c.save();
  c.beginPath(); c.rect(0, 0, W, y + h * 0.2); c.clip();
  c.fillStyle = INK;
  puffs.forEach(([a, b, q]) => { c.beginPath(); c.arc(a, b, q + 3, 0, TAU); c.fill(); });
  puffs.forEach(([a, b, q]) => { c.fillStyle = lin(c, a - q * 0.4, b - q, a + q * 0.3, b + q, light, mid, dark); c.beginPath(); c.arc(a, b, q, 0, TAU); c.fill(); });
  c.lineWidth = 1.7;
  puffs.forEach(([a, b, q]) => {
    for (let i = 0; i < 2; i++) {
      c.strokeStyle = i % 2 ? dark : light;
      c.globalAlpha = 0.5;
      c.beginPath(); c.arc(a, b, q * (0.9 - i * 0.17), PI * 1.15, PI * (1.45 + r() * 0.3)); c.stroke();
    }
  });
  c.restore();
  c.globalAlpha = 1;
  // Base plana con estratos, como en los grabados.
  for (const [d, e, q] of [[0.2, 0.52, 4], [0.29, 0.4, 2.5], [0.37, 0.24, 1.8]]) { c.strokeStyle = d === 0.2 ? INK : mid; c.lineWidth = q; c.beginPath(); c.moveTo(x - w * e, y + h * d); c.lineTo(x + w * e, y + h * d); c.stroke(); }
}

function ridge(c, y, amp, seed, top, bottom, base = 1500) {
  const r = rng(seed);
  const pts = [];
  let h = 0;
  for (let i = 0; i <= 44; i++) {
    h += (r() - 0.5) * 0.7; h *= 0.86;
    pts.push([60 + (i / 44) * 780, y - amp * (0.5 + 0.5 * sin(i * 0.38 + seed) + h * 0.7)]);
  }
  const p = new Path2D();
  p.moveTo(60, base); pts.forEach((q) => p.lineTo(...q)); p.lineTo(840, base); p.closePath();
  ink(c, p, lin(c, 0, y - amp, 0, y + amp * 1.6, top, bottom), 3);
  c.save(); c.clip(p); c.strokeStyle = INK; c.lineWidth = 1.5; c.globalAlpha = 0.5;
  pts.forEach(([x, b], i) => {
    for (let j = 0; j < 3; j++) { c.beginPath(); c.moveTo(x + j * 6, b + j * 3); c.lineTo(x + 14 + j * 9 + r() * 12, b + amp * (0.35 + r() * 0.5)); c.stroke(); }
  });
  c.restore();
}

// ---------- Marco ----------
const WINDOW = 'M84 1386V430C84 200 268 100 450 84C632 100 816 200 816 430V1386Q816 1456 746 1456H154Q84 1456 84 1386Z';
const frame = () => layer((c) => {
  const win = new Path2D(WINDOW);
  const card = new Path2D();
  card.roundRect(4, 4, W - 8, H - 8, 46);
  const mask = new Path2D(card);
  mask.addPath(win);
  c.fillStyle = lin(c, 0, 0, W, H, '#f3dfb4', '#e2c48c', '#f0dbae', '#cfa869');
  c.fill(mask, 'evenodd');
  // Papel: manchas, fibras y borde gastado.
  const r = rng(99);
  c.save();
  c.clip(mask, 'evenodd');
  for (let i = 0; i < 1500; i++) {
    c.globalAlpha = 0.03 + r() * 0.09;
    c.fillStyle = r() > 0.45 ? '#7a4a1c' : '#fff6da';
    c.beginPath(); c.arc(r() * W, r() * H, r() ** 4 * 32 + 0.7, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
  c.shadowColor = 'rgba(82,42,10,.85)'; c.shadowBlur = 38; c.strokeStyle = '#8a5a26'; c.lineWidth = 7; c.stroke(card);
  c.restore();
  // Filetes.
  c.strokeStyle = '#3a2016';
  c.lineWidth = 4; c.beginPath(); c.roundRect(26, 26, W - 52, H - 52, 32); c.stroke();
  c.lineWidth = 1.6; c.beginPath(); c.roundRect(35, 35, W - 70, H - 70, 26); c.stroke();
  c.strokeStyle = INK; c.lineWidth = 17; c.stroke(win);
  c.strokeStyle = gold(c, 84, 84, 816, 1456); c.lineWidth = 10; c.stroke(win);
  c.strokeStyle = '#5b3517'; c.lineWidth = 1.5; c.stroke(win);
  // Roleos en las enjutas.
  for (const sx of [1, -1]) {
    c.save();
    c.translate(W / 2, 0); c.scale(sx, 1); c.translate(-W / 2, 0);
    c.strokeStyle = '#4a2a18'; c.fillStyle = '#4a2a18';
    const roll = (x, y, q, a, d, turns = 1.55) => { c.beginPath(); for (let i = 0; i <= 50; i++) { const k = i / 50; const an = a + d * k * turns * TAU; const s = q * (1 - k * 0.88); c.lineTo(x + cos(an) * s, y + sin(an) * s); } c.stroke(); };
    c.lineWidth = 4;
    roll(104, 108, 44, 0.6, -1); roll(182, 88, 28, 2.4, 1); roll(82, 194, 28, -0.9, 1); roll(248, 72, 17, 2.6, -1); roll(70, 262, 17, -1, -1);
    for (const [x, y, a, l] of [[138, 134, 0.8, 42], [206, 104, 0.35, 32], [98, 220, 1.25, 32], [150, 70, -0.2, 26], [64, 152, 1.8, 26], [272, 78, 0.1, 24], [76, 288, 1.5, 24]]) {
      c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * 0.5, -l * 0.38, l, 0); c.quadraticCurveTo(l * 0.5, l * 0.38, 0, 0); c.fill(); c.restore();
    }
    star(c, 106, 108, 13, 4, 0.2); c.fill();
    star(c, 62, 1478, 16, 4, 0.16); c.fill();
    c.restore();
  }
  for (const [y, q] of [[84, 44], [1456, 40]]) {
    const m = new Path2D(); m.arc(W / 2, y, q, 0, TAU);
    ink(c, m, '#1d1033', 9);
    c.strokeStyle = gold(c, 400, y - q, 500, y + q); c.lineWidth = 5; c.stroke(m);
    c.fillStyle = gold(c, 420, y - 34, 480, y + 34); star(c, W / 2, y, q * 0.8, 8, 0.3); c.fill();
    c.fillStyle = '#fff3cf'; star(c, W / 2, y, q * 0.8, 4, 0.13); c.fill();
  }
});
// Grano de impresión sobre toda la carta.
const grain = () => layer((c) => {
  const r = rng(5);
  const d = c.createImageData(W, H);
  for (let i = 0; i < d.data.length; i += 4) { const v = r() > 0.5 ? 255 : 0; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = r() * 13; }
  c.putImageData(d, 0, 0);
});
const inWindow = (fn) => layer((c) => { c.clip(new Path2D(WINDOW)); fn(c); });

const ROSE = ['#5c1233', '#c2456f', '#ffc2cf'];
const PLUM = ['#35124f', '#8a4bb8', '#e2c0ff'];
const IVORY = ['#8f7aa8', '#e6dcef', '#fffaf0'];

function crescent(c, x, y, r) {
  const p = new Path2D(`M${x + r * 0.38} ${y - r * 0.925}A${r} ${r} 0 1 0 ${x + r * 0.38} ${y + r * 0.925}A${r * 0.94} ${r * 0.94} 0 0 1 ${x + r * 0.38} ${y - r * 0.925}Z`);
  glow(c, x - r * 0.3, y, r * 2.6, 'rgba(255,205,120,.4)');
  ink(c, p, gold(c, x - r, y - r, x + r * 0.4, y + r), 4);
  hatch(c, p, -0.8, 6, 'rgba(110,62,16,.28)', 1.2);
}

// ---------- 1. Corazón ----------
function amor() {
  const back = inWindow((c) => {
    c.fillStyle = rad(c, 450, 740, 860, '#e2688a', '#96264f', '#4a0f38', '#1c0720');
    c.fillRect(0, 0, W, H);
    rays(c, 450, 740, 250, 800, 120, 'rgba(255,214,160,.5)', 3);
    stars(c, rng(3), 90, 1400);
    c.strokeStyle = gold(c, 200, 400, 700, 1100); c.lineWidth = 3;
    c.beginPath(); c.arc(450, 740, 318, 0, TAU); c.stroke();
    c.setLineDash([2, 15]); c.lineWidth = 6; c.beginPath(); c.arc(450, 740, 338, 0, TAU); c.stroke(); c.setLineDash([]);
    for (const s of [1, -1]) {
      c.save(); c.translate(450, 0); c.scale(s, 1); c.translate(-450, 0);
      vine(c, [[330, 1440], [190, 1330], [150, 1130], [205, 940], [135, 740], [190, 540], [165, 370], [270, 240]], { seed: 8, leaves: 24, size: 84, green: ['#28392f', '#94a873'], blooms: [[0.97, 40, ROSE], [0.76, 48, PLUM], [0.6, 60, ROSE], [0.42, 46, PLUM], [0.28, 72, ROSE], [0.12, 60, PLUM]] });
      c.restore();
    }
    flower(c, 450, 1325, 92, 0.3, ROSE, 6);
  });
  const body = 'M438 1018C330 940 250 832 268 706C282 612 372 580 446 634C486 584 586 578 630 654C676 740 634 852 562 930C520 976 480 1006 438 1018Z';
  const heart = layer((c) => {
    const tubes = [
      [[[392, 660], [372, 560], [388, 470]], 34, 30, 0], [[[480, 660], [452, 540], [505, 472], [580, 500], [604, 590]], 46, 34, 1],
      [[[472, 500], [452, 440], [446, 396]], 20, 17, 0], [[[520, 484], [524, 420], [528, 376]], 20, 17, 0], [[[570, 500], [596, 444], [610, 402]], 19, 16, 0],
      [[[430, 640], [330, 585], [262, 560]], 32, 25, 2], [[[560, 640], [650, 600], [700, 610]], 28, 22, 2],
    ];
    tubes.forEach(([p, a, b]) => tube(c, p, a, b, INK, 5));
    tubes.forEach(([p, a, b, tone]) => {
      const f = [['#7d1a35', '#ef8a8f'], ['#8f1f36', '#ff9e90'], ['#5e1f58', '#c57ab8']][tone];
      tube(c, p, a, b, lin(c, p[0][0] - 60, 380, p[0][0] + 90, 660, f[1], f[0]));
      const s = curve(p, 40);
      c.save(); c.translate(-a * 0.34, -a * 0.18); trace(c, s); c.strokeStyle = 'rgba(255,226,206,.5)'; c.lineWidth = 5; c.stroke(); c.restore();
      c.strokeStyle = 'rgba(50,6,22,.55)'; c.lineWidth = 1.8;
      s.forEach((q, i) => { if (i % 3) return; const w = lerp(a, b, q.k); c.beginPath(); c.moveTo(q.x - sin(q.a) * w * 0.95, q.y + cos(q.a) * w * 0.95); c.lineTo(q.x - sin(q.a) * w * 0.2, q.y + cos(q.a) * w * 0.2); c.stroke(); });
      if (tone === 1) return;
      const e = s[40];
      c.save(); c.translate(e.x, e.y); c.rotate(e.a); const o = new Path2D(); o.ellipse(b * 0.5, 0, b * 0.42, b * 0.98, 0, 0, TAU); ink(c, o, '#2c0718', 4); c.strokeStyle = f[1]; c.lineWidth = 3; c.beginPath(); c.ellipse(b * 0.5, 0, b * 0.52, b * 1.06, 0, 0, TAU); c.stroke(); c.restore();
    });
    const p = new Path2D(body);
    ink(c, p, rad(c, 385, 720, 380, '#ff9c94', '#d43a50', '#8c1434', '#3d0620'), 7);
    c.save(); c.clip(p);
    // Volumen con líneas de contorno.
    c.strokeStyle = 'rgba(45,2,20,.5)'; c.lineWidth = 2.2;
    for (let i = 0; i < 40; i++) { const k = i / 40; c.beginPath(); c.moveTo(670 - k * 40, 610 + k * 330); c.quadraticCurveTo(600 - k * 90, 690 + k * 310, 520 - k * 60, 770 + k * 260); c.stroke(); }
    c.strokeStyle = 'rgba(255,214,200,.4)'; c.lineWidth = 2.4;
    for (let i = 0; i < 13; i++) { c.beginPath(); c.arc(455, 850, 175 - i * 6, PI * (1.04 + i * 0.005), PI * (1.3 - i * 0.012)); c.stroke(); }
    c.restore();
    c.strokeStyle = 'rgba(60,4,28,.8)'; c.lineWidth = 8;
    trace(c, curve([[446, 636], [430, 740], [470, 850], [440, 1000]], 50)); c.stroke();
  });
  // Grietas reparadas con oro.
  const cracks = [[[500, 610], [478, 690], [520, 760], [486, 840], [506, 920]], [[520, 760], [580, 780], [622, 752]], [[486, 840], [420, 862], [372, 838]], [[478, 690], [410, 700], [350, 668], [296, 690]], [[372, 838], [330, 800]], [[580, 780], [592, 850]], [[410, 700], [392, 762]]].map((p) => p.flatMap(([x, y], i, a) => { const n = a[i + 1]; return n ? [[x, y], [lerp(x, n[0], 0.4) + 11, lerp(y, n[1], 0.4) - 9], [lerp(x, n[0], 0.7) - 8, lerp(y, n[1], 0.7) + 7]] : [[x, y]]; }));
  const seam = (c, w) => { cracks.forEach((p) => { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.lineWidth = w; c.stroke(); }); };
  return { back, draw(c, t) {
    const beat = max(0, sin(t * TAU * 3)) ** 6 + 0.55 * max(0, sin(t * TAU * 3 - 1.1)) ** 8;
    glow(c, 450, 760, 430, 'rgba(255,120,130,.55)', 0.5 + beat * 0.5);
    c.save();
    c.translate(450, 800); c.scale(1.12 + beat * 0.035, 1.12 + beat * 0.035); c.translate(-450, -800);
    c.drawImage(heart, 0, 0);
    c.strokeStyle = INK; seam(c, 9);
    c.save(); c.shadowColor = '#ffc55e'; c.shadowBlur = 10 + beat * 34; c.strokeStyle = gold(c, 300, 600, 620, 920); seam(c, 5); c.restore();
    c.restore();
  }, lights: [[450, 270, 34], [290, 420, 16], [610, 420, 16], [330, 1110, 18], [570, 1110, 18], [450, 1160, 22]] };
}

// ---------- 2. Faroles y camino ----------
function lantern(c, x, y, s, lit) {
  c.save(); c.translate(x, y); c.scale(s, s);
  glow(c, 0, 70, 250, 'rgba(255,170,70,.75)', lit);
  const g = gold(c, -50, 0, 50, 150);
  const dome = new Path2D('M-46 20C-40 -14 -16 -22 -10 -44H10C16 -22 40 -14 46 20Z');
  const glass = new Path2D('M-38 24H38L46 116H-46Z');
  const base = new Path2D('M-54 116H54L42 136H18L8 160H-8L-18 136H-42Z');
  const ringP = new Path2D(); ringP.arc(0, -56, 12, 0, TAU);
  c.strokeStyle = INK; c.lineWidth = 11; c.stroke(ringP); c.strokeStyle = g; c.lineWidth = 5; c.stroke(ringP);
  ink(c, glass, rad(c, 0, 78, 74, '#fffbe0', '#ffd069', '#e07a22'), 5);
  glow(c, 0, 80, 70, 'rgba(255,240,180,.9)', lit);
  c.fillStyle = '#fffdf0'; c.beginPath(); c.moveTo(0, 46); c.quadraticCurveTo(19, 82, 0, 98); c.quadraticCurveTo(-19, 82, 0, 46); c.fill();
  for (const [a, b] of [[-14, -17], [14, 17]]) { c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.moveTo(a, 24); c.lineTo(b, 116); c.stroke(); c.strokeStyle = g; c.lineWidth = 4; c.stroke(); }
  ink(c, dome, g, 5); hatch(c, dome, 1.2, 7, 'rgba(70,34,8,.5)', 1.5);
  ink(c, base, g, 5);
  c.fillStyle = INK; star(c, 0, -2, 12, 4, 0.2); c.fill();
  c.restore();
}
function trabajo() {
  const cx = (v) => 480 + sin(v * PI * 2.15 + 0.5) * 175 * (1 - v) ** 0.75 + v * 40;
  const py = (v) => 1500 - 560 * v;
  const wd = (v) => 205 * (1 - v) ** 1.35 + 5;
  const back = inWindow((c) => {
    c.fillStyle = lin(c, 0, 80, 0, 980, '#150c3a', '#3d1f78', '#a2468f', '#f08a62', '#ffd58c');
    c.fillRect(0, 0, W, H);
    stars(c, rng(17), 120, 620);
    glow(c, 520, 930, 560, 'rgba(255,190,100,.8)');
    rays(c, 520, 930, 95, 640, 84, 'rgba(255,232,170,.6)', 3.4);
    const sun = new Path2D(); sun.arc(520, 930, 84, 0, TAU);
    ink(c, sun, rad(c, 520, 930, 86, '#fffbe2', '#ffe08d', '#f5a83e'), 4);
    cloud(c, 700, 720, 380, 96, 4, ['#4b2470', '#a4559b', '#ffc09a']);
    cloud(c, 250, 800, 330, 78, 9, ['#4b2470', '#94509c', '#ffb092']);
    ridge(c, 960, 100, 3, '#8c5aa6', '#4d2a75');
    ridge(c, 1010, 74, 7, '#573279', '#2d1853');
    ridge(c, 1085, 60, 12, '#33205a', '#150b2c');
    // Laderas junto al camino.
    c.fillStyle = lin(c, 0, 940, 0, 1480, '#2f2a55', '#170e2b'); c.fillRect(60, 1070, 800, 440);
    const r = rng(23);
    c.lineWidth = 2;
    for (let i = 0; i < 1300; i++) { const y = 1062 + r() * 410; const k = (y - 1062) / 410; const x = 80 + r() * 740; c.strokeStyle = ['#4d4a80', '#6b5b96', '#2a2348', '#8a75a8'][i % 4]; c.globalAlpha = 0.7; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 2, y - 10, x + (r() - 0.5) * 16, y - 10 - 24 * k); c.stroke(); }
    c.globalAlpha = 1;
    // Losas en perspectiva.
    const rows = [0]; while (rows[rows.length - 1] < 0.995) { const v = rows[rows.length - 1]; rows.push(min(1, v + 0.062 * (1 - v) + 0.006)); }
    for (let i = rows.length - 2; i >= 0; i--) {
      const [v0, v1] = [rows[i], rows[i + 1]];
      const cuts = [-1, -0.36 + (r() - 0.5) * 0.4, 0.34 + (r() - 0.5) * 0.4, 1];
      for (let j = 0; j < 3; j++) {
        const q = (v, u) => [cx(v) + wd(v) * u, py(v)];
        const p = new Path2D();
        const a = q(v0, cuts[j]); const b = q(v0, cuts[j + 1]); const d = q(v1, cuts[j + 1]); const e = q(v1, cuts[j]);
        p.moveTo(...a); p.lineTo(...b); p.lineTo(...d); p.lineTo(...e); p.closePath();
        const w = r() * 0.25 + v0 * 0.55;
        ink(c, p, lin(c, a[0], a[1], e[0], e[1], `rgb(${120 + w * 130},${78 + w * 100},${96 + w * 30})`, `rgb(${190 + w * 65},${130 + w * 95},${110 + w * 40})`), max(0.8, 5 * (1 - v0)));
        if (v0 < 0.6) hatch(c, p, 0.25 + r(), 9, 'rgba(50,20,50,.3)', 1.3);
      }
    }
    // Árbol que enmarca la escena.
    const wood = lin(c, 60, 0, 260, 0, '#6b4058', '#3b2140', '#1c0f28');
    const limbs = [[[[90, 1500], [150, 1180], [118, 860], [160, 560], [270, 380], [440, 290], [640, 280], [770, 330]], 62, 7], [[[160, 600], [120, 430], [170, 280], [280, 190]], 28, 5], [[[300, 365], [420, 230], [560, 170]], 18, 4], [[[60, 1500], [180, 1450], [290, 1475]], 30, 6]];
    limbs.forEach(([p, a, b]) => tube(c, p, a, b, INK, 5));
    limbs.forEach(([p, a, b]) => tube(c, p, a, b, wood));
    limbs.forEach(([p, a, b]) => { const s = curve(p, 80); for (let j = -4; j <= 4; j++) { c.beginPath(); s.forEach((q, i) => { const w = lerp(a, b, q.k) * j * 0.21 + sin(i * 0.5 + j) * 2.5; const x = q.x - sin(q.a) * w; const y = q.y + cos(q.a) * w; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.strokeStyle = j < 0 ? 'rgba(12,4,20,.7)' : 'rgba(230,170,150,.4)'; c.lineWidth = 2; c.stroke(); } });
    const tones = [['#4a1f63', '#b77ad6'], ['#6d2a5e', '#e79ab8'], ['#7a4a1e', '#f0c56c'], ['#33205a', '#8d6bc4']];
    limbs.slice(0, 3).forEach(([p], n) => curve(p, 70).forEach((q) => { if (n === 0 && q.k < 0.5) return; for (let j = 0; j < 3; j++) { const l = 34 + r() * 30; leaf(c, q.x + (r() - 0.5) * 70, q.y + (r() - 0.6) * 62, r() * TAU, l, l * 0.3, ...tones[Math.floor(r() * 4)]); } }));
    for (let i = 0; i < 26; i++) { const left = i % 2; const y = 1225 + (i / 26) * 235; const x = left ? 105 + r() * 130 : 700 + r() * 110; if (abs(x - cx((1500 - y) / 560)) < wd((1500 - y) / 560) + 30) continue; leaf(c, x, y, -1.2 + r(), 52, 14, '#2c3d33', '#8fa577'); flower(c, x, y, 20 + (y - 1200) * 0.11, r() * 6, i % 3 ? PLUM : ROSE); }
    c.strokeStyle = INK; c.lineWidth = 6;
    for (const [x, y0, y1] of [[405, 300, 462], [630, 285, 372]]) { c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke(); c.strokeStyle = '#e4b865'; c.lineWidth = 2.5; c.setLineDash([7, 5]); c.stroke(); c.setLineDash([]); c.strokeStyle = INK; c.lineWidth = 6; }
  });
  return { back, draw(c, t) {
    const f = (o) => 0.75 + 0.15 * sin((t * 4 + o) * TAU) + 0.1 * sin((t * 9 + o) * TAU);
    glow(c, 520, 930, 330, 'rgba(255,214,130,.6)', 0.45 + 0.3 * sin(t * TAU));
    for (const [x, y, s, o] of [[405, 530, 1.18, 0], [630, 425, 0.92, 0.4]]) lantern(c, x, y, s, f(o));
    // Luciérnagas que avanzan por el camino.
    for (let i = 0; i < 7; i++) { const v = (t + i / 7) % 1; sparkle(c, cx(v) + sin(i * 9) * wd(v) * 0.6, py(v) - 26 * (1 - v) - 8, 20 * (1 - v * 0.75), sin(v * PI)); }
  }, lights: [[250, 470, 15], [745, 540, 20], [500, 620, 14], [300, 660, 16]] };
}

// ---------- 3. Mano y llave ----------
function crecimiento() {
  const back = inWindow((c) => {
    c.fillStyle = rad(c, 450, 560, 980, '#5a2f9a', '#2a1560', '#130a33', '#080416');
    c.fillRect(0, 0, W, H);
    rays(c, 450, 560, 150, 560, 96, 'rgba(255,218,140,.6)', 3.4);
    stars(c, rng(31), 170, 1300);
    c.strokeStyle = gold(c, 200, 300, 700, 900); c.lineWidth = 3;
    c.beginPath(); c.arc(450, 560, 292, 0, TAU); c.stroke();
    c.setLineDash([2, 15]); c.lineWidth = 6; c.beginPath(); c.arc(450, 560, 312, 0, TAU); c.stroke(); c.setLineDash([]);
    crescent(c, 465, 232, 62);
    for (const s of [1, -1]) {
      c.save(); c.translate(450, 0); c.scale(s, 1); c.translate(-450, 0);
      vine(c, [[300, 1470], [175, 1370], [140, 1190], [195, 1010], [130, 830], [165, 680]], { seed: 14, leaves: 20, size: 86, green: ['#233a38', '#86a98c'], blooms: [[0.98, 36, PLUM], [0.72, 54, ROSE], [0.45, 66, PLUM], [0.2, 76, ROSE]] });
      c.restore();
    }
    // Mano de quiromancia.
    const parts = [
      [[[362, 1070], [336, 940], [318, 822]], 35, 22], [[[424, 1050], [414, 900], [406, 752]], 37, 23], [[[488, 1050], [496, 905], [503, 768]], 36, 22], [[[546, 1080], [576, 960], [597, 852]], 32, 19],
      [[[400, 1230], [300, 1150], [252, 1070], [222, 972]], 60, 23], [[[400, 1110], [450, 1090], [512, 1110]], 78, 74], [[[430, 1190], [462, 1190]], 118, 116], [[[446, 1240], [450, 1380], [450, 1540]], 96, 92],
    ];
    parts.forEach(([p, a, b]) => tube(c, p, a, b, INK, 6));
    const skin = lin(c, 250, 800, 640, 1450, '#fff0d8', '#f4d2b0', '#d39c86', '#8d5770');
    parts.forEach(([p, a, b]) => tube(c, p, a, b, skin));
    c.strokeStyle = 'rgba(92,40,56,.75)'; c.lineWidth = 3;
    // Contornos entre dedos, falanges y sombreado.
    for (const p of [[[391, 1040], [380, 960]], [[456, 1030], [455, 950]], [[520, 1045], [532, 975]], [[330, 1185], [372, 1230], [386, 1300]]]) { trace(c, curve(p, 20)); c.stroke(); }
    c.lineWidth = 2.2;
    parts.slice(0, 5).forEach(([p, a, b], n) => { const s = curve(p, 40); for (const k of n === 4 ? [28] : [15, 28]) for (const d of [0, 6]) { const q = s[k]; const w = lerp(a, b, q.k) * 0.62; const [x, y] = [q.x + cos(q.a) * d, q.y + sin(q.a) * d]; c.beginPath(); c.moveTo(x - sin(q.a) * w, y + cos(q.a) * w); c.quadraticCurveTo(x - cos(q.a) * 6, y - sin(q.a) * 6, x + sin(q.a) * w, y - cos(q.a) * w); c.stroke(); } });
    c.strokeStyle = 'rgba(92,40,66,.42)'; c.lineWidth = 2;
    parts.slice(0, 4).forEach(([p, a, b]) => curve(p, 30).forEach((q, i) => { if (i < 6) return; const w = lerp(a, b, q.k); c.beginPath(); c.moveTo(q.x + w * 0.92, q.y); c.lineTo(q.x + w * 0.38, q.y + 7); c.stroke(); }));
    for (let i = 0; i < 34; i++) { const y = 1130 + i * 9; const e = y < 1290 ? 572 - (y - 1130) * 0.2 : 540; c.beginPath(); c.moveTo(e, y); c.lineTo(e - 62 + (i % 3) * 9, y + 16); c.stroke(); }
    // Puño bordado.
    const cuff = new Path2D('M318 1372Q450 1330 582 1372L612 1500H288Z');
    ink(c, cuff, lin(c, 300, 1350, 600, 1480, '#5b2f99', '#2b1460', '#140933'), 6);
    c.strokeStyle = gold(c, 300, 1360, 600, 1420); c.lineWidth = 7; c.beginPath(); c.moveTo(318, 1378); c.quadraticCurveTo(450, 1336, 582, 1378); c.stroke();
    c.lineWidth = 3; c.beginPath(); c.moveTo(314, 1396); c.quadraticCurveTo(450, 1354, 586, 1396); c.stroke();
    flower(c, 310, 1405, 62, 0.4, PLUM, 6); flower(c, 590, 1405, 62, 1, ROSE, 6);
  });
  const key = layer((c) => {
    const bow = new Path2D();
    for (const [x, y] of [[450, 392], [398, 458], [502, 458]]) { bow.moveTo(x + 36, y); bow.arc(x, y, 36, 0, TAU); }
    const solid = new Path2D('M436 480H464V506H474V524H464V716H470V732H464V752L450 766L436 752V732H430V716H436V524H426V506H436Z');
    const bits = new Path2D('M464 640H520V656H506V668H520V706H498V692H486V706H464Z');
    const g = gold(c, 370, 360, 540, 760);
    c.strokeStyle = INK; c.lineWidth = 27; c.stroke(bow); c.lineWidth = 11; c.stroke(solid); c.stroke(bits);
    c.strokeStyle = g; c.lineWidth = 16; c.stroke(bow);
    c.fillStyle = g; c.fill(solid); c.fill(bits);
    c.strokeStyle = 'rgba(255,250,220,.85)'; c.lineWidth = 3; c.beginPath(); c.moveTo(443, 530); c.lineTo(443, 712); c.stroke();
    for (const [x, y] of [[450, 392], [398, 458], [502, 458]]) { c.beginPath(); c.arc(x, y, 39, PI * 0.95, PI * 1.5); c.stroke(); }
    const gem = new Path2D('M450 418L472 446L450 478L428 446Z');
    ink(c, gem, lin(c, 430, 420, 470, 476, '#f0d9ff', '#9a5be6', '#40158a'), 5);
    c.strokeStyle = 'rgba(80,42,10,.6)'; c.lineWidth = 2; for (let y = 545; y < 710; y += 9) { c.beginPath(); c.moveTo(453, y); c.lineTo(463, y + 5); c.stroke(); }
  });
  const lines = [[[330, 1130], [400, 1098], [480, 1118], [545, 1080]], [[332, 1160], [420, 1160], [520, 1205]], [[352, 1140], [410, 1200], [412, 1300]], [[470, 1310], [462, 1200], [474, 1100]]].map((p) => curve(p, 40));
  return { back, draw(c, t) {
    const y = sin(t * TAU) * 13;
    glow(c, 450, 560 + y, 330, 'rgba(255,205,110,.75)', 0.65 + 0.25 * sin(t * TAU * 2));
    c.save(); c.shadowColor = '#ffc55e'; c.shadowBlur = 24; c.drawImage(key, 0, y); c.restore();
    c.save(); c.shadowColor = '#ffb84a'; c.shadowBlur = 10 + 12 * (0.5 + 0.5 * sin(t * TAU)); c.strokeStyle = '#b8762a'; c.lineWidth = 4.5;
    lines.forEach((l) => { trace(c, l); c.stroke(); }); c.restore();
    // Destellos que suben de la palma a la llave.
    for (let i = 0; i < 9; i++) { const v = (t + i / 9) % 1; sparkle(c, 450 + sin(i * 5.1 + v * 4) * (90 - v * 50), 1090 - v * 400, 15 + 8 * sin(i), sin(v * PI) * 0.95); }
  }, lights: [[250, 350, 24], [650, 350, 24], [210, 560, 15], [690, 560, 15], [620, 760, 17], [270, 760, 17]] };
}

// ---------- 4. Puerta y sendero ----------
function rumbo() {
  const open = new Path2D('M282 1130V640A168 168 0 0 1 618 640V1130Z');
  const back = inWindow((c) => {
    const r = rng(41);
    c.fillStyle = '#120c22'; c.fillRect(0, 0, W, H);
    const block = (x, y, w, h) => {
      const v = r() * 26; const p = new Path2D(); p.roundRect(x + 3, y + 3, w - 6, h - 6, 9);
      ink(c, p, lin(c, x, y, x + w * 0.4, y + h, `rgb(${92 + v},${80 + v},${128 + v})`, `rgb(${50 + v},${42 + v},${80 + v})`, `rgb(${30 + v * 0.6},${24 + v * 0.6},${54 + v * 0.6})`), 4);
      hatch(c, p, 0.5 + r() * 0.5, 8, 'rgba(12,6,26,.45)', 1.6);
      c.strokeStyle = 'rgba(214,200,250,.3)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 12, y + 7); c.lineTo(x + w - 14, y + 7); c.stroke();
    };
    for (let y = 70, n = 0; y < 1150; y += 74, n++) for (let x = 20 - (n % 2) * 62; x < 880; ) { const w = 96 + r() * 66; block(x, y, w, 74); x += w; }
    // Paisaje al otro lado.
    c.save(); c.clip(open);
    c.fillStyle = lin(c, 0, 470, 0, 1130, '#0e0a34', '#35207a', '#8e3f96', '#f28a7c', '#ffd79a'); c.fillRect(270, 460, 360, 680);
    stars(c, rng(6), 520, 900);
    crescent(c, 396, 640, 48);
    cloud(c, 520, 930, 260, 60, 3, ['#4c2470', '#a552a0', '#ffb59a']);
    ridge(c, 1010, 60, 5, '#6d3f95', '#35205f', 1140);
    for (const [x, h, w] of [[300, 210, 30], [338, 150, 23], [560, 170, 25], [596, 240, 32], [524, 110, 18]]) { const p = new Path2D(`M${x} ${1090 - h}C${x + w} ${1090 - h * 0.5} ${x + w} 1070 ${x + 5} 1096H${x - 5}C${x - w} 1070 ${x - w} ${1090 - h * 0.5} ${x} ${1090 - h}Z`); ink(c, p, lin(c, x - w, 0, x + w, 0, '#43306f', '#120a26'), 2.5); hatch(c, p, 1.35, 6, 'rgba(150,120,200,.35)', 1.3); }
    c.fillStyle = lin(c, 0, 1060, 0, 1130, '#3b2763', '#1b1036'); c.fillRect(270, 1082, 360, 60);
    c.restore();
    // Dovelas y jambas.
    const wedge = (a0, a1, r0, r1) => { const p = new Path2D(); p.arc(450, 640, r1, a0, a1); p.arc(450, 640, r0, a1, a0, true); p.closePath(); const v = r() * 30; ink(c, p, lin(c, 280, 420, 620, 720, `rgb(${168 + v},${146 + v},${190 + v})`, `rgb(${92 + v},${74 + v},${128 + v})`), 5); hatch(c, p, a0, 8, 'rgba(24,12,44,.4)', 1.7); };
    for (let i = 0; i < 13; i++) wedge(PI + (i / 13) * PI + 0.008, PI + ((i + 1) / 13) * PI - 0.008, 170, 240);
    for (const x of [210, 620]) for (let y = 640; y < 1130; y += 70) block(x, y, 72, 70);
    const kst = new Path2D('M418 384H482L474 478H426Z'); ink(c, kst, gold(c, 418, 384, 482, 478), 5); c.fillStyle = INK; star(c, 450, 430, 28, 4, 0.2); c.fill();
    // Hoja de la puerta, abierta hacia adentro.
    const door = new Path2D('M618 1130V640C616 570 596 530 566 498L520 556C512 590 508 620 508 660V1092Z');
    ink(c, door, lin(c, 508, 0, 618, 0, '#8a5638', '#4d2b30', '#24121f'), 6);
    c.save(); c.clip(door); c.strokeStyle = 'rgba(16,6,14,.8)'; c.lineWidth = 3; for (const x of [534, 561, 589]) { c.beginPath(); c.moveTo(x, 480); c.lineTo(x, 1140); c.stroke(); } c.restore();
    hatch(c, door, 1.52, 7, 'rgba(255,196,130,.16)', 1.3);
    c.strokeStyle = gold(c, 510, 600, 618, 1100); c.lineWidth = 9; for (const [a, b] of [[690, 676], [1000, 1022]]) { c.beginPath(); c.moveTo(512, a); c.lineTo(616, b); c.stroke(); }
    c.lineWidth = 6; c.beginPath(); c.arc(530, 868, 17, 0, TAU); c.stroke(); c.fillStyle = '#ffe9ad'; star(c, 564, 800, 36, 4, 0.14); c.fill();
    // Escalones.
    for (let i = 0; i < 5; i++) {
      const y = 1130 + i * 70; const x0 = 236 - i * 42; const x1 = 664 + i * 42;
      const top = new Path2D(`M${x0 + 26} ${y}H${x1 - 26}L${x1} ${y + 34}H${x0}Z`); ink(c, top, lin(c, 450, y, 450, y + 34, '#7a659e', '#b7a0cf'), 5);
      const front = new Path2D(`M${x0} ${y + 34}H${x1}V${y + 72}H${x0}Z`); ink(c, front, lin(c, 0, y + 34, 0, y + 72, '#5c4a84', '#281b48'), 5); hatch(c, front, 1.5, 9, 'rgba(14,6,30,.5)', 1.8);
      for (let j = 1; j < 4; j++) { const x = lerp(x0, x1, j / 4 + (r() - 0.5) * 0.1); c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y + 36); c.lineTo(x, y + 70); c.stroke(); }
    }
    // Hiedra con flores blancas.
    vine(c, [[120, 1470], [180, 1270], [110, 1060], [180, 860], [130, 660], [215, 470], [340, 350], [470, 320]], { seed: 52, leaves: 36, size: 78, green: ['#1f3a34', '#7fa585'], blooms: [[0.98, 34, IVORY], [0.82, 46, IVORY], [0.66, 38, PLUM], [0.5, 52, IVORY], [0.33, 44, PLUM], [0.17, 62, IVORY], [0.04, 56, PLUM]] });
    vine(c, [[790, 1470], [730, 1290], [790, 1090], [725, 890], [785, 690], [715, 520], [620, 400]], { seed: 77, leaves: 32, size: 74, green: ['#1f3a34', '#7fa585'], blooms: [[0.95, 38, IVORY], [0.75, 46, PLUM], [0.55, 48, IVORY], [0.33, 54, IVORY], [0.12, 60, PLUM]] });
  });
  const path = curve([[402, 1062], [440, 1088], [396, 1130], [452, 1184], [548, 1238], [520, 1300], [386, 1346], [352, 1400], [440, 1470]], 160);
  return { back, draw(c, t) {
    glow(c, 410, 1040, 260, 'rgba(255,196,130,.6)', 0.55 + 0.2 * sin(t * TAU));
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const [w, a, col] of [[34, 0.12, '#ffcf86'], [18, 0.28, '#ffdf9f'], [8, 0.8, '#ffeec4'], [3, 1, '#ffffff']]) { c.strokeStyle = col; c.globalAlpha = a; for (let i = 0; i < 160; i += 4) { c.lineWidth = w * (0.35 + (i / 160) * 0.95); c.beginPath(); path.slice(i, i + 5).forEach((q, j) => (j ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y))); c.stroke(); } }
    c.restore();
    for (let i = 0; i < 6; i++) { const v = (t + i / 6) % 1; const q = path[Math.round((1 - v) * 160)]; sparkle(c, q.x, q.y, 13 + (1 - v) * 26, sin(v * PI)); }
  }, lights: [[480, 720, 34], [350, 780, 13], [450, 560, 15], [430, 860, 12]] };
}

export const ILLUSTRATIONS = { amor, proposito: trabajo, crecimiento, guia: rumbo };

/** Prepara una carta y devuelve su función de dibujo; t va de 0 a 1 y el loop cierra solo. */
export function makeIllustration(name) {
  const scene = ILLUSTRATIONS[name]();
  const front = frame();
  const noise = grain();
  return (c, w, h, t) => {
    c.save();
    c.clearRect(0, 0, w, h);
    c.scale(w / W, h / H);
    c.imageSmoothingQuality = 'high';
    c.lineCap = c.lineJoin = 'round';
    c.drawImage(scene.back, 0, 0);
    c.save();
    c.clip(new Path2D(WINDOW));
    scene.draw(c, t);
    scene.lights.forEach(([x, y, r], i) => { const k = 0.5 + 0.5 * sin((t * (1 + (i % 2)) + i * 0.23) * TAU); sparkle(c, x, y, r * (0.65 + 0.5 * k), 0.35 + 0.65 * k); });
    c.fillStyle = rad(c, 450, 760, 860, 'rgba(0,0,0,0)', 'rgba(0,0,0,0)', 'rgba(6,2,16,.7)');
    c.fillRect(0, 0, W, H);
    c.restore();
    c.drawImage(front, 0, 0);
    c.globalCompositeOperation = 'source-atop';
    c.drawImage(noise, 0, 0);
    c.restore();
  };
}
