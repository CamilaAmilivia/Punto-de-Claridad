import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Output, BufferTarget, Mp4OutputFormat, WebMOutputFormat, CanvasSource } from 'mediabunny';
import * as O from './objects.js';
import * as S from './symbols.js';
import { ILLUSTRATIONS, makeIllustration, W, H } from './illustrations.js';

const { TAU } = O;
const s = (t, k = 1, ph = 0) => Math.sin((t * k + ph) * TAU);

function envMap(renderer) {
  const sc = new THREE.Scene();
  sc.background = new THREE.Color(0x05021a);
  const box = (color, i, pos, size) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(i) }));
    m.position.set(...pos);
    sc.add(m);
  };
  box(0x8f6bff, 9, [4, 5, 3], [3, 0.2, 3]);
  box(0x3b3bff, 6, [-5, 1, 3], [0.2, 4, 3]);
  box(0xd0b8ff, 10, [0, 4, 6], [2, 0.4, 0.4]);
  box(0xb03bff, 5, [2, -5, 2], [4, 0.2, 3]);
  return new THREE.PMREMGenerator(renderer).fromScene(sc, 0.03).texture;
}

// Cada escena devuelve { scene, camera, update(t) } con t en [0,1) y movimiento cíclico.
function stage(aspect, fov, z, neb) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, aspect, 0.1, 60);
  camera.position.z = z;
  const nebula = O.makeNebula(neb);
  nebula.material.uniforms.uA.value = aspect;
  scene.add(nebula);
  const key = new THREE.PointLight(0xa78bff, 60);
  key.position.set(3, 4, 5);
  const fill = new THREE.PointLight(0x4038ff, 40);
  fill.position.set(-5, 0, 4);
  scene.add(key, fill);
  return { scene, camera, nebula };
}

function hero(aspect, portrait) {
  const st = stage(aspect, 32, 10, { center: portrait ? [0.55, 0.66] : [0.68, 0.55], radius: portrait ? 0.95 : 1.15, power: 1.15 });
  const { scene, camera, nebula } = st;
  const zodiac = S.makeZodiac();
  scene.add(zodiac.group);
  // Abanico de cartas delante de la rueda; la del medio gira y muestra dorso y frente.
  const L = portrait ? { wheel: [0, 1.42, 0, 1.2], fan: [0, 0.12, 1.1, 0.5, 0.48] } : { wheel: [2.75, 0.68, 0, 1.86], fan: [2.45, -1.3, 1.2, 0.74, 0.76] };
  const fan = ['dorso', 'proposito', 'crecimiento', 'guia', 'amor'].map((kind, i) => {
    const card = i === 2 ? S.makeTwoSided(kind) : O.makeCard(kind, 0.8);
    card.scale.setScalar(L.fan[3] * (i === 2 ? 1.12 : 1));
    scene.add(card);
    return card;
  });
  const dust = O.makeDust(3, 900, [15, 9, 9], 74, 1.1);
  dust.position.x = portrait ? 0 : 2.2;
  scene.add(dust);
  const update = (t) => {
    nebula.material.uniforms.uT.value = t;
    dust.material.uniforms.uT.value = t;
    camera.position.x = s(t) * 0.22;
    camera.position.y = s(t, 1, 0.25) * 0.12;
    camera.lookAt(0, 0, 0);
    zodiac.update(t);
    zodiac.group.position.set(L.wheel[0], L.wheel[1] + s(t) * 0.05, L.wheel[2]);
    zodiac.group.scale.setScalar(L.wheel[3]);
    zodiac.group.rotation.set(-0.08 + s(t, 1, 0.2) * 0.04, -0.16 + s(t, 1, 0.05) * 0.1, 0);
    fan.forEach((card, i) => {
      const k = i - 2;
      const mid = k === 0;
      card.position.set(L.fan[0] + k * L.fan[4], L.fan[1] - k * k * 0.07 + (mid ? 0.16 : 0) + s(t, 1, i * 0.18) * 0.06, L.fan[2] + (mid ? 0.55 : -Math.abs(k) * 0.12));
      // La vuelta se concentra en el centro del loop: arranca y termina de frente.
      const q = THREE.MathUtils.smootherstep(t, 0.3, 0.75);
      card.rotation.set(-0.16 + s(t, 1, i * 0.2) * 0.05, mid ? q * TAU : -k * 0.1 + s(t, 1, i * 0.15) * 0.1, -k * 0.17 + s(t, 1, i * 0.11) * 0.02);
    });
  };
  return { scene, camera, update, bloom: [0.42, 0.55, 0.72] };
}

function ritual(aspect) {
  const { scene, camera, nebula } = stage(aspect, 30, 6, { center: [0.55, 0.5], radius: 1.1, power: 1.1 });
  const c = O.makeCard('guia', 0.8);
  c.scale.setScalar(2.05);
  scene.add(c);
  const dust = O.makeDust(8, 600, [9, 5, 5], 62, 1);
  scene.add(dust);
  return {
    scene, camera, bloom: [0.4, 0.5, 0.72],
    update(t) {
      nebula.material.uniforms.uT.value = t;
      dust.material.uniforms.uT.value = t;
      c.position.set(0.25, s(t) * 0.06, 0);
      c.rotation.set(-0.34 + s(t, 1, 0.25) * 0.07, 0.3 * s(t), -0.48 + s(t, 1, 0.5) * 0.03);
    },
  };
}

const JOBS = {
  'hero': { w: 1920, h: 1080, sec: 8, make: (a) => hero(a, false), rate: 4.2e6 },
  'hero-mobile': { w: 900, h: 1350, sec: 8, make: (a) => hero(a, true), rate: 2.4e6 },
  'ritual': { w: 1600, h: 900, sec: 8, make: ritual, rate: 2.6e6 },
};
// Tarjetas de temas: ilustración 2D, a más del doble del tamaño en pantalla para que se vea nítida en retina.
const CARD = { w: 720, h: 1232, sec: 5, rate: 1.7e6 };
const FPS = 30;
const save = (name, body) => fetch(`/save?name=${encodeURIComponent(name)}`, { method: 'POST', body });
const log = (m) => fetch('/log', { method: 'POST', body: String(m) });

async function encode(canvas, draw, frames, format, codec, bitrate) {
  const output = new Output({ format, target: new BufferTarget() });
  const src = new CanvasSource(canvas, { codec, bitrate, keyFrameInterval: 4, latencyMode: 'quality' });
  output.addVideoTrack(src, { frameRate: FPS });
  await output.start();
  for (let i = 0; i < frames; i++) {
    draw(i / frames);
    await src.add(i / FPS, 1 / FPS);
  }
  await output.finalize();
  return output.target.buffer;
}

async function run() {
  const q = new URLSearchParams(location.search);
  const only = q.get('only') ? q.get('only').split(',') : null;
  const still = q.get('still') === '1';
  await document.fonts.load('74px Bellefair');
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  O.loadArt();
  for (const kind of Object.keys(ILLUSTRATIONS)) {
    const cv = new OffscreenCanvas(W, H);
    makeIllustration(kind)(cv.getContext('2d'), W, H, 0.12);
    O.addArt(kind, cv);
  }
  const env = envMap(renderer);

  if (!still && (!only || only.includes('cartas'))) {
    for (const k of ['dorso', 'sol', 'luna', 'estrella']) {
      const cv = new OffscreenCanvas(480, 825);
      const c = cv.getContext('2d');
      c.imageSmoothingQuality = 'high';
      c.drawImage(O.art[k].color, 0, 0, 480, 825);
      await save(`img/carta-${k}.webp`, await cv.convertToBlob({ type: 'image/webp', quality: 0.8 }));
    }
  }

  const list = Object.entries(JOBS).flatMap(([base, job]) => [[base, job, false], [`${base}-dia`, job, true]]);
  await cards(only, still);
  for (const [name, job, day] of list) {
    if (only && !only.includes(name)) continue;
    O.theme.day = day;
    // De noche, contraste de cine. De día, colores fieles y sin resplandor, que lavaría el fondo claro.
    renderer.toneMapping = day ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = day ? 1 : 1.15;
    renderer.setPixelRatio(1);
    renderer.setSize(job.w, job.h, false);
    const sc = job.make(job.w / job.h);
    sc.scene.environment = env;
    const rt = new THREE.WebGLRenderTarget(job.w, job.h, { type: THREE.HalfFloatType, samples: 8 });
    const comp = new EffectComposer(renderer, rt);
    comp.addPass(new RenderPass(sc.scene, sc.camera));
    if (!day) comp.addPass(new UnrealBloomPass(new THREE.Vector2(job.w, job.h), ...sc.bloom));
    comp.addPass(new OutputPass());
    const draw = (t) => { sc.update(t); comp.render(); };
    draw(0);
    draw(0);
    const poster = await new Promise((r) => renderer.domElement.toBlob(r, 'image/webp', 0.8));
    await save(`${still ? 'out' : 'img'}/${name}.webp`, poster);
    if (!still) {
      const frames = job.sec * FPS;
      const mp4 = await encode(renderer.domElement, draw, frames, new Mp4OutputFormat({ fastStart: 'in-memory' }), 'avc', job.rate);
      await save(`videos/${name}.mp4`, mp4);
      const webm = await encode(renderer.domElement, draw, frames, new WebMOutputFormat(), 'vp9', job.rate * 0.6);
      await save(`videos/${name}.webm`, webm);
    }
    comp.dispose();
    rt.dispose();
  }
}

async function cards(only, still) {
  for (const name of Object.keys(ILLUSTRATIONS)) {
    if (only && !only.includes(name)) continue;
    const draw = makeIllustration(name);
    const big = new OffscreenCanvas(CARD.w, CARD.h);
    draw(big.getContext('2d'), CARD.w, CARD.h, 0);
    await save(`${still ? 'out' : 'img'}/${name}.webp`, await big.convertToBlob({ type: 'image/webp', quality: 0.84 }));
    if (still) continue;
    const cv = document.createElement('canvas');
    cv.width = CARD.w;
    cv.height = CARD.h;
    const c = cv.getContext('2d', { alpha: false });
    const frame = (t) => { draw(c, CARD.w, CARD.h, t); };
    await save(`videos/${name}.mp4`, await encode(cv, frame, CARD.sec * FPS, new Mp4OutputFormat({ fastStart: 'in-memory' }), 'avc', CARD.rate));
    await save(`videos/${name}.webm`, await encode(cv, frame, CARD.sec * FPS, new WebMOutputFormat(), 'vp9', CARD.rate * 0.65));
  }
}

run().then(() => fetch('/done'), async (e) => { await log(e.stack || e); fetch('/done?error=1'); });
