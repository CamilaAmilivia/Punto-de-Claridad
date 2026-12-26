import * as THREE from 'three';
import { star } from './cards.js';
import { TAU, theme, makeMoon, makeCard } from './objects.js';

// ---------- Zodíaco ----------
// Glifos dibujados a mano en una grilla de 100×100, de Aries a Piscis.
const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`;
const GLYPHS = [
  'M50 90V40C50 15 38 10 28 12C16 15 14 30 22 38M50 40C50 15 62 10 72 12C84 15 86 30 78 38',
  `${circle(50, 64, 24)}M18 12C24 36 36 40 50 40S76 36 82 12`,
  'M18 14C38 26 62 26 82 14M18 86C38 74 62 74 82 86M36 22V78M64 22V78',
  `${circle(28, 38, 12)}${circle(72, 62, 12)}M16 36C22 14 60 10 86 28M84 64C78 86 40 90 14 72`,
  `${circle(30, 58, 13)}M42 52C36 36 28 30 34 18C42 4 66 6 68 26C70 44 54 62 56 78C58 90 72 90 80 80`,
  'M12 22C20 18 24 24 24 32V76M24 32C28 16 44 16 44 32V76M44 32C48 16 64 16 64 32V70C64 82 72 90 84 90M64 42C72 28 88 34 86 48C84 64 68 76 54 86',
  'M14 84H86M14 66H38C24 54 26 26 50 26S76 54 62 66H86',
  'M12 22C20 18 24 24 24 32V76M24 32C28 16 44 16 44 32V76M44 32C48 16 64 16 64 32V70C64 82 72 86 86 80M78 70L88 79L80 90',
  'M16 84L84 16M54 16H84V46M28 46L54 72',
  'M12 20C22 18 26 28 26 38V66M26 38C30 18 50 16 50 36V70C50 84 44 90 36 90M50 62C52 48 78 46 80 62C82 78 56 80 50 66',
  'M12 42L28 28L40 42L56 28L68 42L88 28M12 70L28 56L40 70L56 56L68 70L88 56',
  'M22 12C42 34 42 66 22 88M78 12C58 34 58 66 78 88M20 50H80',
];

function plane(size, px, draw, color) {
  const cv = new OffscreenCanvas(px, px);
  const c = cv.getContext('2d');
  c.strokeStyle = c.fillStyle = '#fff';
  c.lineCap = c.lineJoin = 'round';
  c.translate(px / 2, px / 2);
  draw(c, px / 2);
  const map = new THREE.CanvasTexture(cv);
  map.anisotropy = 16;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshBasicMaterial({ map, color, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
  );
}

const ring = (c, r, w) => { c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); };

/** Rueda de radio ~1: signos que se encienden en orden, anillos que giran y ocho fases lunares. */
export function makeZodiac() {
  const ink = () => (theme.day ? new THREE.Color(0.1, 0.035, 0.42) : new THREE.Color(0.62, 0.5, 1.25));
  const grp = new THREE.Group();

  const disc = plane(2.1, 1024, (c, h) => {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, h * 0.95);
    g.addColorStop(0, 'rgba(255,255,255,.55)');
    g.addColorStop(0.9, 'rgba(255,255,255,.5)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(-h, -h, h * 2, h * 2);
  }, theme.day ? new THREE.Color(0.82, 0.75, 1) : new THREE.Color(0.012, 0.005, 0.06));
  disc.position.z = -0.03;

  const frame = plane(2, 2048, (c, h) => {
    for (const [r, w] of [[0.985, 7], [0.955, 3], [0.7, 5], [0.68, 2]]) ring(c, r * h, w);
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) / 12) * TAU;
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(Math.cos(a) * 0.7 * h, Math.sin(a) * 0.7 * h);
      c.lineTo(Math.cos(a) * 0.955 * h, Math.sin(a) * 0.955 * h);
      c.stroke();
    }
  }, ink());

  // Con simetría de 12, girar 30° por vuelta cierra el loop sin salto.
  const ticks = plane(2.24, 2048, (c, h) => {
    for (let i = 0; i < 144; i++) {
      const a = (i / 144) * TAU;
      const big = i % 12 === 0;
      c.save();
      c.rotate(a);
      c.lineWidth = big ? 6 : 3;
      if (big) { star(c, 0, -h * 0.95, 30, 4, 0.18); c.fill(); }
      else { c.beginPath(); c.moveTo(0, -h * 0.905); c.lineTo(0, -h * (i % 6 ? 0.92 : 0.945)); c.stroke(); }
      c.restore();
    }
  }, ink());
  const inner = plane(1.36, 1024, (c, h) => {
    ring(c, h * 0.97, 3);
    ring(c, h * 0.5, 4);
    for (let i = 0; i < 24; i++) {
      c.save();
      c.rotate((i / 24) * TAU);
      c.lineWidth = 3;
      c.beginPath();
      if (i % 2) { c.moveTo(0, -h * 0.53); c.lineTo(0, -h * 0.62); }
      else { c.moveTo(-16, -h * 0.53); c.lineTo(0, -h * 0.66); c.lineTo(16, -h * 0.53); }
      c.stroke();
      c.restore();
    }
  }, ink());

  const signs = GLYPHS.map((d) => {
    const g = plane(0.2, 256, (c) => {
      c.scale(1.95, 1.95);
      c.translate(-50, -50);
      c.lineWidth = 7.5;
      c.stroke(new Path2D(d));
    }, ink());
    g.userData.base = g.material.color.clone();
    return g;
  });

  const core = makeMoon([-0.5, 0.35, 0.8]);
  core.scale.setScalar(0.27);
  const phases = Array.from({ length: 8 }, (_, i) => {
    const p = (i / 8) * TAU;
    const moon = makeMoon([Math.sin(p), 0.12, -Math.cos(p)], 48);
    moon.scale.setScalar(0.068);
    return moon;
  });
  grp.add(disc, frame, ticks, inner, core, ...signs, ...phases);

  // Orden fijo de capas: el disco nunca tapa los signos.
  disc.renderOrder = 1;
  [frame, ticks, inner].forEach((o) => (o.renderOrder = 2));
  signs.forEach((o) => (o.renderOrder = 3));

  const update = (t) => {
    const swing = Math.sin(t * TAU) * 0.07;
    frame.rotation.z = swing;
    ticks.rotation.z = (-t * TAU) / 12;
    inner.rotation.z = (t * TAU) / 12;
    core.rotation.y = 2.6 + Math.sin(t * TAU) * 0.3;
    signs.forEach((g, i) => {
      const a = Math.PI / 2 - (i / 12) * TAU + swing;
      g.position.set(Math.cos(a) * 0.828, Math.sin(a) * 0.828, 0.01);
      // Destello que recorre los doce signos una vez por loop.
      let d = Math.abs(t - i / 12);
      d = Math.min(d, 1 - d);
      const k = Math.exp(-(d * d) / 0.0045);
      g.material.color.copy(g.userData.base);
      if (theme.day) g.material.color.lerp(new THREE.Color(0.36, 0.08, 1), k);
      else g.material.color.multiplyScalar(1 + k * 2.2);
      g.scale.setScalar(1 + k * 0.22);
    });
    phases.forEach((m, i) => {
      const a = Math.PI / 2 - (i / 8) * TAU - swing;
      m.position.set(Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0.05);
    });
  };
  return { group: grp, update };
}

/** Carta con dorso y frente, para poder girarla entera. */
export function makeTwoSided(kind) {
  const g = new THREE.Group();
  const front = makeCard(kind, 0.85);
  const back = makeCard('dorso', 0.7);
  front.position.z = 0.012;
  back.position.z = -0.012;
  back.rotation.y = Math.PI;
  g.add(front, back);
  return g;
}
