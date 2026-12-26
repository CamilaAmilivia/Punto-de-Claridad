// Arte de las cartas dibujado por código (canvas 2D). Paleta: negro, violeta, blanco.
export const CW = 1024;
export const CH = 1760;

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function roundRect(c, inset, r) {
  c.beginPath();
  c.roundRect(inset, inset, CW - inset * 2, CH - inset * 2, r);
}

function spiral(c, x, y, r, turns, start, dir) {
  c.beginPath();
  for (let i = 0; i <= 60; i++) {
    const k = i / 60;
    const a = start + dir * k * turns * Math.PI * 2;
    const rr = r * (1 - k * 0.92);
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.stroke();
}

function leaf(c, x, y, a, l) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(l * 0.5, -l * 0.32, l, 0);
  c.quadraticCurveTo(l * 0.5, l * 0.32, 0, 0);
  c.stroke();
  c.restore();
}

export function star(c, x, y, r, points = 4, inner = 0.14, rot = 0) {
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = rot - Math.PI / 2 + (i * Math.PI) / points;
    const rr = i % 2 ? r * inner : r;
    c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath();
}

// Filigrana con simetría doble: una rama aleatoria repetida en los cuatro cuadrantes.
function filigree(c, seed, clear) {
  const r = rng(seed);
  const items = [];
  let tries = 0;
  while (items.length < 46 && tries++ < 6000) {
    const x = 120 + r() * (CW / 2 - 130);
    const y = 120 + r() * (CH / 2 - 130);
    const rad = 24 + r() * 62;
    if (Math.hypot(x - CW / 2, y - CH / 2) < clear + rad) continue;
    if (items.some((i) => Math.hypot(i.x - x, i.y - y) < (i.rad + rad) * 0.93)) continue;
    items.push({ x, y, rad, a: r() * 6.28, d: r() > 0.5 ? 1 : -1, k: r() });
  }
  for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    c.save();
    c.translate(CW / 2, CH / 2);
    c.scale(sx, sy);
    c.translate(-CW / 2, -CH / 2);
    for (const i of items) {
      c.lineWidth = 3.4;
      if (i.k < 0.72) {
        spiral(c, i.x, i.y, i.rad, 1.7, i.a, i.d);
        for (let j = 0; j < 4; j++) {
          const a = i.a + j * 1.35;
          leaf(c, i.x + Math.cos(a) * i.rad, i.y + Math.sin(a) * i.rad, a + i.d * 0.9, 26);
        }
      } else {
        star(c, i.x, i.y, i.rad * 0.62, 4, 0.2, 0);
        c.fill();
      }
    }
    c.restore();
  }
}

function rays(c, x, y, r0, r1, n) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const long = i % 2 === 0;
    const R = long ? r1 : r0 + (r1 - r0) * 0.62;
    const w = (Math.PI / n) * 0.62;
    c.beginPath();
    if (long) {
      c.moveTo(x + Math.cos(a - w) * r0, y + Math.sin(a - w) * r0);
      c.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R);
      c.lineTo(x + Math.cos(a + w) * r0, y + Math.sin(a + w) * r0);
      c.stroke();
    } else {
      for (let k = 0; k <= 24; k++) {
        const q = k / 24;
        const rr = r0 + (R - r0) * q;
        const aa = a + Math.sin(q * Math.PI * 2) * 0.035;
        c.lineTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr);
      }
      c.stroke();
    }
  }
}

function crescent(c, x, y, r, flip = 1) {
  c.beginPath();
  c.arc(x, y, r, Math.PI * 0.5, Math.PI * 1.5, flip < 0);
  c.ellipse(x, y, r * 0.55, r, 0, Math.PI * 1.5, Math.PI * 0.5, flip > 0);
  c.closePath();
}

function face(c, x, y, r) {
  c.lineWidth = 5;
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(x + s * r * 0.16, y - r * 0.12);
    c.quadraticCurveTo(x + s * r * 0.38, y - r * 0.3, x + s * r * 0.6, y - r * 0.1);
    c.quadraticCurveTo(x + s * r * 0.38, y + r * 0.04, x + s * r * 0.16, y - r * 0.12);
    c.stroke();
    c.beginPath();
    c.arc(x + s * r * 0.38, y - r * 0.13, r * 0.07, 0, 7);
    c.fill();
    c.beginPath();
    c.moveTo(x + s * r * 0.1, y - r * 0.3);
    c.quadraticCurveTo(x + s * r * 0.4, y - r * 0.52, x + s * r * 0.68, y - r * 0.28);
    c.stroke();
  }
  c.beginPath();
  c.moveTo(x - r * 0.1, y - r * 0.3);
  c.quadraticCurveTo(x - r * 0.04, y + r * 0.1, x - r * 0.13, y + r * 0.24);
  c.quadraticCurveTo(x, y + r * 0.34, x + r * 0.13, y + r * 0.24);
  c.stroke();
  c.beginPath();
  c.moveTo(x - r * 0.27, y + r * 0.5);
  c.quadraticCurveTo(x - r * 0.08, y + r * 0.41, x, y + r * 0.46);
  c.quadraticCurveTo(x + r * 0.08, y + r * 0.41, x + r * 0.27, y + r * 0.5);
  c.quadraticCurveTo(x, y + r * 0.66, x - r * 0.27, y + r * 0.5);
  c.moveTo(x - r * 0.27, y + r * 0.5);
  c.quadraticCurveTo(x, y + r * 0.53, x + r * 0.27, y + r * 0.5);
  c.stroke();
}

const motifs = {
  dorso(c, x, y) {
    crescent(c, x + 60, y, 215);
    c.fill();
    c.lineWidth = 5;
    c.beginPath();
    c.arc(x, y, 268, 0, 7);
    c.stroke();
    c.setLineDash([4, 18]);
    c.beginPath();
    c.arc(x, y, 296, 0, 7);
    c.stroke();
    c.setLineDash([]);
    star(c, x + 96, y - 8, 92, 8, 0.24);
    c.fill();
    for (const s of [-1, 1]) {
      for (const [d, r] of [[430, 74], [585, 52], [700, 34]]) {
        crescent(c, x + 18 * s, y + s * d, r, -s);
        c.fill();
      }
    }
  },
  sol(c, x, y) {
    rays(c, x, y, 224, 440, 36);
    c.lineWidth = 7;
    c.beginPath();
    c.arc(x, y, 212, 0, 7);
    c.stroke();
    c.lineWidth = 3;
    c.beginPath();
    c.arc(x, y, 194, 0, 7);
    c.stroke();
    face(c, x, y, 190);
  },
  luna(c, x, y) {
    c.setLineDash([3, 15]);
    c.lineWidth = 6;
    c.beginPath();
    c.arc(x, y, 330, 0, 7);
    c.stroke();
    c.setLineDash([]);
    crescent(c, x + 80, y, 275);
    c.fill();
    star(c, x + 120, y, 120, 4, 0.12);
    c.fill();
    for (let i = 0; i < 9; i++) {
      const a = -1.2 + i * 0.3;
      star(c, x + Math.cos(a) * 270, y + Math.sin(a) * 270, i % 2 ? 16 : 30, 4, 0.2);
      c.fill();
    }
  },
  estrella(c, x, y) {
    c.lineWidth = 4;
    rays(c, x, y, 150, 330, 24);
    star(c, x, y, 400, 4, 0.1);
    c.fill();
    star(c, x, y, 240, 4, 0.16, Math.PI / 4);
    c.fill();
    c.lineWidth = 5;
    c.beginPath();
    c.arc(x, y, 350, 0, 7);
    c.stroke();
  },
};

// Devuelve { color, glow }: el segundo sólo tiene las líneas y alimenta el brillo.
export function drawCard(kind, title, numeral) {
  const make = (withBase) => {
    const cv = new OffscreenCanvas(CW, CH);
    const c = cv.getContext('2d');
    if (withBase) {
      const g = c.createRadialGradient(CW / 2, CH / 2, 60, CW / 2, CH / 2, 1050);
      g.addColorStop(0, '#351a8f');
      g.addColorStop(0.45, '#1b0d59');
      g.addColorStop(1, '#070420');
      c.fillStyle = g;
    } else c.fillStyle = '#000';
    c.fillRect(0, 0, CW, CH);

    const ink = c.createLinearGradient(0, 0, CW, CH);
    ink.addColorStop(0, '#8f7dff');
    ink.addColorStop(0.5, '#e6deff');
    ink.addColorStop(1, '#7a5cff');
    c.strokeStyle = ink;
    c.fillStyle = ink;
    c.lineCap = 'round';
    c.lineJoin = 'round';

    c.globalAlpha = 0.62;
    filigree(c, kind.length * 97 + 11, kind === 'dorso' ? 310 : 400);
    c.globalAlpha = 1;

    // Claro central para que el motivo respire.
    const halo = c.createRadialGradient(CW / 2, CH / 2, 120, CW / 2, CH / 2, 470);
    const base = withBase ? '26,15,96' : '0,0,0';
    halo.addColorStop(0, `rgba(${base},.95)`);
    halo.addColorStop(0.75, `rgba(${base},.7)`);
    halo.addColorStop(1, `rgba(${base},0)`);
    c.fillStyle = halo;
    c.fillRect(0, 0, CW, CH);
    c.fillStyle = ink;

    motifs[kind](c, CW / 2, CH / 2);

    c.lineWidth = 9;
    roundRect(c, 34, 52);
    c.stroke();
    c.lineWidth = 3;
    roundRect(c, 56, 38);
    c.stroke();
    roundRect(c, 92, 22);
    c.stroke();
    for (let i = 0; i < 40; i++) {
      const y = 130 + (i * (CH - 260)) / 39;
      for (const x of [74, CW - 74]) {
        c.beginPath();
        c.arc(x, y, i % 4 ? 3 : 7, 0, 7);
        c.fill();
      }
    }

    if (title) {
      for (const [y, text, size] of [[176, numeral, 74], [CH - 176, title, title.length > 9 ? 56 : 74]]) {
        c.fillStyle = withBase ? '#0c0733' : '#000';
        c.beginPath();
        c.roundRect(CW / 2 - 270, y - 58, 540, 116, 58);
        c.fill();
        c.stroke();
        c.fillStyle = ink;
        c.font = `${size}px Bellefair, Georgia, serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.letterSpacing = '10px';
        c.fillText(text, CW / 2 + 5, y + 6);
        c.letterSpacing = '0px';
      }
    }
    return cv;
  };
  return { color: make(true), glow: make(false) };
}

// Versión desenfocada con margen transparente: profundidad de campo barata y sin ruido.
