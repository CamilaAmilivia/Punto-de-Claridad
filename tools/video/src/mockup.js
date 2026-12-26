// Video de presentación con luz trazada por rayos. La página real, grabada con capture.mjs, corre en los dos dispositivos.
import * as THREE from 'three/webgpu';
import { WebGLRenderer } from 'three';
import { Steady } from './steady.js';
import { WebGPUPathTracer, OIDNDenoiser } from 'three-gpu-pathtracer/webgpu';
import { PhysicalCamera, GradientEquirectTexture } from 'three-gpu-pathtracer';
import { initUNetFromURL } from 'oidn-webgpu';
import { Output, BufferTarget, Mp4OutputFormat, CanvasSource } from 'mediabunny';
import { buildSet } from './set.js';
import { V, roundPlane, smooth, lerp } from './kit.js';

const FPS = 30; const SECONDS = 20; const LAPTOP_START = 0.7; const PHONE_START = 10.9;
const q = new URLSearchParams(location.search);
const vertical = q.get('only') === 'vertical'; const still = q.get('still') === '1';
const opt = (k, d) => Number(q.get(k) ?? d);
const SPP = opt('spp', 8); const TRACE = opt('trace', 0.7); const SCALE = opt('scale', 1);
const [OW, OH] = (vertical ? [1080, 1920] : [1920, 1080]).map((n) => Math.round((n * SCALE) / 2) * 2);
const log = (m) => fetch('/log', { method: 'POST', body: String(m) });

const KEYS = vertical ? [
  [0, [-1.5, 3.3, 9.6], [0.0, 1.0, -0.4]], [3.4, [-0.6, 2.7, 8.6], [0, 1.05, -0.5]], [6.6, [-0.15, 2.2, 7.4], [0, 1.0, -0.7]], [10, [0.2, 2.1, 7.2], [0, 1.0, -0.7]],
  [12.6, [2.2, 1.45, 5.1], [2.42, 0.95, 0.7]], [16.8, [2.0, 1.35, 5.0], [2.4, 0.95, 0.7]], [20, [1.6, 2.7, 12.2], [1.0, 0.95, 0]],
] : [
  [0, [-2.1, 2.75, 7.0], [0.3, 1.0, -0.4]], [3.4, [-0.75, 2.15, 5.7], [0.12, 1.05, -0.6]], [6.6, [-0.2, 1.75, 4.1], [0, 1.1, -0.9]], [10, [0.3, 1.7, 3.95], [0.05, 1.08, -0.9]],
  [12.6, [2.0, 1.4, 4.6], [2.35, 0.95, 0.7]], [16.8, [1.85, 1.3, 4.3], [2.4, 0.95, 0.7]], [20, [0.75, 2.15, 7.1], [0.75, 1.0, 0]],
];
// Hermite con tangentes suaves: la cámara nunca frena en seco ni cambia de golpe de dirección.
function track(t, slot) {
  let i = 0; while (i < KEYS.length - 2 && t >= KEYS[i + 1][0]) i++;
  const [a, b] = [KEYS[i], KEYS[i + 1]]; const d = b[0] - a[0]; const u = Math.min(1, (t - a[0]) / d);
  const tan = (k, c) => (k <= 0 || k >= KEYS.length - 1 ? 0 : (KEYS[k + 1][slot][c] - KEYS[k - 1][slot][c]) / (KEYS[k + 1][0] - KEYS[k - 1][0]));
  return V(...[0, 1, 2].map((c) => (2 * u ** 3 - 3 * u ** 2 + 1) * a[slot][c] + (u ** 3 - 2 * u ** 2 + u) * d * tan(i, c) + (-2 * u ** 3 + 3 * u ** 2) * b[slot][c] + (u ** 3 - u ** 2) * d * tan(i + 1, c)));
}

// Pantallas: imagen de la página lista para proyectar, y su color medio para iluminar la mesa.
async function makeScreens() {
  const info = Object.fromEntries(await Promise.all(['compu', 'celu'].map(async (n) => [n, await (await fetch(`/out/pantallas/${n}/info.json`)).json()])));
  const cv = { compu: Object.assign(document.createElement('canvas'), { width: 2160, height: 1350 }), celu: Object.assign(document.createElement('canvas'), { width: 780, height: 1688 }) };
  const tiny = Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d', { willReadFrequently: true });
  const shown = {}; const mean = {};
  async function draw(n, t) {
    const f = Math.max(0, Math.min(info[n].frames - 1, Math.round(t * FPS))); if (shown[n] === f) return false; shown[n] = f;
    const img = await createImageBitmap(await (await fetch(`/out/pantallas/${n}/${f}.jpg`)).blob()); const c = cv[n].getContext('2d', { willReadFrequently: n === 'celu' });
    if (n === 'compu') {
      c.drawImage(img, 0, 0); const p = info[n].cursors[f];
      if (p) { c.save(); c.translate(p[0] * 1.5, p[1] * 1.5); c.scale(2.3, 2.3); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 6; c.shadowOffsetY = 2; const a = new Path2D('M0 0V17L4.4 13L7.2 19.4L10 18.2L7.2 12H13Z'); c.fillStyle = '#111'; c.fill(a); c.shadowColor = 'transparent'; c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(a); c.restore(); }
    } else {
      c.drawImage(img, 0, 100); const [r, g, b] = c.getImageData(4, 103, 1, 1).data; c.fillStyle = `rgb(${r},${g},${b})`; c.fillRect(0, 0, 780, 101);
      const ink = r + g + b > 380 ? '#120a2a' : '#fff'; c.fillStyle = ink; c.font = '600 33px Helvetica Neue'; c.textAlign = 'center'; c.fillText('9:41', 128, 66);
      for (let i = 0; i < 4; i++) { c.beginPath(); c.roundRect(588 + i * 12, 58 - i * 6, 8, 10 + i * 6, 2); c.fill(); }
      c.strokeStyle = ink; c.lineWidth = 2.5; c.beginPath(); c.roundRect(652, 43, 46, 24, 7); c.stroke(); c.beginPath(); c.roundRect(656, 47, 34, 16, 4); c.fill(); c.beginPath(); c.roundRect(701, 50, 4, 10, 2); c.fill();
      c.fillStyle = '#000'; c.beginPath(); c.roundRect(278, 26, 224, 64, 32); c.fill();
      const tap = info[n].tap; if (tap) { const k = (f / FPS - tap[0] + 0.35) / 0.8; if (k > 0 && k < 1) { c.globalAlpha = Math.sin(k * Math.PI) * 0.6; c.fillStyle = '#b9a2ff'; c.beginPath(); c.arc(tap[1] * 2, tap[2] * 2 + 100, 34 + k * 26, 0, 7); c.fill(); c.globalAlpha = 1; } }
    }
    img.close(); tiny.drawImage(cv[n], 0, 0, 8, 8); const d = tiny.getImageData(0, 0, 8, 8).data; const s = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) s[k] += (d[i + k] / 255) ** 2.2 / 64; mean[n] = s; return true;
  }
  return { cv, mean, draw };
}

async function run() {
  const screens = await makeScreens();
  const t0 = performance.now(); const set = await buildSet();
  const scene = new THREE.Scene(); scene.add(set.group);
  const env = new GradientEquirectTexture(); env.topColor.set(0x3a3450); env.bottomColor.set(0x4a2a18); env.update(); scene.environment = env; scene.background = new THREE.Color(0x05030a); scene.environmentIntensity = opt('env', 0.14);
  // Luna por la ventana: pasa entre los barrotes y las hojas y dibuja su sombra en la pared.
  const moon = new THREE.SpotLight(0xaebcff, opt('moon', 620), 0, 0.42, 0.5, 2); moon.radius = 0.12; moon.position.set(-9.5, 9, 6); moon.target.position.set(1.8, 2.4, -4.4); scene.add(moon, moon.target);
  const bars = new THREE.Group(); const barMat = new THREE.MeshStandardMaterial({ color: 0x222222 }); for (const [w, h, x, y] of [[0.12, 5, 0, 0], [5, 0.12, 0, 0.6], [5, 0.12, 0, -0.75], [0.12, 5, 1.25, 0], [0.12, 5, -1.25, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), barMat); m.position.set(x, y, 0); bars.add(m); }
  bars.position.copy(moon.position).lerp(moon.target.position, 0.3); bars.lookAt(moon.position); scene.add(bars);
  // Una vela más, fuera de cuadro, del lado de quien mira.
  const near = new THREE.RectAreaLight(0xff9d52, opt('near', 40), 0.7, 0.7); near.position.set(-4.6, 2.6, 4.4); near.lookAt(0.3, 0.2, 0.6); near.visibleToCameraRays = false; scene.add(near);
  scene.updateMatrixWorld(true);

  const renderer = new THREE.WebGPURenderer({ antialias: false, trackTimestamp: true }); renderer.setPixelRatio(1); renderer.setSize(Math.round(OW * TRACE), Math.round(OH * TRACE), false); renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = opt('exp', 1.35); await renderer.init();
  const camera = new PhysicalCamera(vertical ? 38 : 31, OW / OH, 0.05, 80);
  const pt = new WebGPUPathTracer(renderer); Object.assign(pt, { maxBounces: opt('bounces', 9), maxSamples: SPP, renderDelay: 0, fadeDuration: 0, minSamples: 0, dynamicLowRes: false, targetFrameTime: 90, filterGlossyFactor: 1, clampIndirect: 6, stableNoise: false, synchronizeRenderSize: true });
  const denoiser = new OIDNDenoiser({ initUNetFromURL, auxWeightsUrl: '/__oidn/rt_hdr_alb_nrm.tza' }); denoiser.addEventListener('error', (e) => log('oidn: ' + (e.error?.stack ?? e.error))); pt.setDenoiser(denoiser);

  // Las pantallas se proyectan aparte, así el texto queda nítido y con su color exacto.
  const gl = new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); gl.setSize(OW, OH, false); gl.setClearColor(0, 0);
  const overlay = {}; for (const n of ['compu', 'celu']) { const tex = new THREE.CanvasTexture(screens.cv[n]); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16; const s = set[n]; const m = new THREE.Mesh(roundPlane(s.w, s.h, s.r), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); s.anchor.updateWorldMatrix(true, false); m.matrixAutoUpdate = false; m.matrix.copy(s.anchor.matrixWorld); const sc = new THREE.Scene(); sc.add(m); overlay[n] = { tex, scene: sc, center: V().setFromMatrixPosition(s.anchor.matrixWorld) }; }

  // Letras del teclado retroiluminadas.
  { const k = set.keys; k.map.anisotropy = 16; k.anchor.updateWorldMatrix(true, false); const m = new THREE.Mesh(new THREE.PlaneGeometry(k.w, k.h), new THREE.MeshBasicMaterial({ map: k.map, transparent: true, opacity: 0.5, color: 0xffe9d2, toneMapped: false })); m.matrixAutoUpdate = false; m.matrix.copy(k.anchor.matrixWorld); overlay.compu.scene.add(m); }
  const steady = new Steady(gl, OW, OH);
  const final = Object.assign(document.createElement('canvas'), { width: OW, height: OH }); const fc = final.getContext('2d', { alpha: false }); fc.imageSmoothingQuality = 'high';
  const soft = Object.assign(document.createElement('canvas'), { width: OW >> 2, height: OH >> 2 }); const sc2 = soft.getContext('2d');
  const vig = fc.createRadialGradient(OW / 2, OH / 2, Math.min(OW, OH) * 0.45, OW / 2, OH / 2, Math.hypot(OW, OH) * 0.58); vig.addColorStop(0, 'rgba(8,4,8,0)'); vig.addColorStop(1, 'rgba(8,4,8,.5)');
  const raf = () => new Promise((r) => requestAnimationFrame(r));
  let ready = false;

  async function draw(t) {
    const changed = await Promise.all([screens.draw('compu', t - LAPTOP_START), screens.draw('celu', t - PHONE_START)]);
    camera.position.copy(track(t, 1)).add(V(Math.sin(t * 0.9) * 0.012, Math.sin(t * 1.3 + 1) * 0.009, 0)); camera.lookAt(track(t, 2));
    const onPhone = smooth(10.4, 12.2, t) * (1 - smooth(17.2, 19, t)); const point = V(0, 1.1, -1.25).lerp(V(2.5, 0.95, 0.8), onPhone);
    const focus = point.sub(camera.position).dot(camera.getWorldDirection(V())); camera.focusDistance = focus; camera.bokehSize = opt('bokeh', 130) * (1 - 0.7 * smooth(17, 18.8, t)); camera.updateMatrixWorld(true);
    for (const n of ['compu', 'celu']) { const m = screens.mean[n]; const l = set[n].light; const k = Math.max(...m, 1e-3); l.color.setRGB(m[0] / k, m[1] / k, m[2] / k); l.intensity = k * (n === 'compu' ? 5 : 2.6); }
    set.flames.forEach(({ flame, power, seed }) => { const f = 0.9 + 0.06 * Math.sin(t * 8.3 + seed * 2) + 0.04 * Math.sin(t * 14.9 + seed); flame.material.emissiveIntensity = power * f * opt('fire', 3); flame.scale.set(1.04 - f * 0.04, 0.9 + f * 0.12, 1.04 - f * 0.04); flame.rotation.set(Math.sin(t * 2.1 + seed) * 0.035, 0, Math.sin(t * 2.7 + seed * 3) * 0.05); });
    scene.updateMatrixWorld(true);
    if (!ready) { await pt.setScene(scene, camera); ready = true; } else { pt.updateTransforms(); pt.updateMaterials(); pt.updateLights(); pt.updateCamera(); }
    const s0 = performance.now(); let n = 0; do { await raf(); pt.renderSample(); n++; } while (!pt.complete && performance.now() - s0 < 120000);
    const s1 = performance.now(); pt.renderSample(); draw.info = `${n} pasadas, ${Math.round(s1 - s0)} ms, muestreo ${Math.round(pt.getRenderTime())} ms`; fc.globalCompositeOperation = 'source-over'; fc.filter = 'contrast(1.1) saturate(1.14)'; steady.run(renderer.domElement, scene, camera); fc.drawImage(gl.domElement, 0, 0, OW, OH);
    // Pantallas, desenfocadas si no son el foco.
    ['compu', 'celu'].forEach((k, i) => { const o = overlay[k]; if (changed[i]) o.tex.needsUpdate = true; gl.render(o.scene, camera); const d = o.center.clone().sub(camera.position).dot(camera.getWorldDirection(V())); const coc = Math.abs(1 - focus / d) * camera.bokehSize * 1e-3 * (OH / (2 * Math.tan((camera.fov * Math.PI) / 360))) / focus; fc.globalCompositeOperation = 'lighter'; fc.globalAlpha = k === 'celu' ? 0.88 : 1; fc.filter = coc > 1 ? `blur(${(coc * 0.3).toFixed(2)}px)` : 'none'; fc.drawImage(gl.domElement, 0, 0); fc.globalAlpha = 1; });
    // Halo suave alrededor de las luces, como un filtro de lente.
    sc2.globalCompositeOperation = 'copy'; sc2.filter = 'brightness(.72) contrast(2.6)'; sc2.drawImage(final, 0, 0, soft.width, soft.height); fc.globalCompositeOperation = 'screen'; fc.filter = `blur(${Math.round(OH * 0.022)}px)`; fc.globalAlpha = 0.34; fc.drawImage(soft, 0, 0, OW, OH); fc.globalAlpha = 1; fc.filter = 'none'; fc.globalCompositeOperation = 'source-over';
    fc.fillStyle = vig; fc.fillRect(0, 0, OW, OH);
    const fade = Math.max(1 - t / 0.5, (t - (SECONDS - 0.7)) / 0.7, 0); if (fade > 0 && !still) { fc.fillStyle = `rgba(6,3,6,${Math.min(1, fade)})`; fc.fillRect(0, 0, OW, OH); }
    return performance.now() - s0;
  }
  const tag = vertical ? 'vertical' : 'horizontal'; const save = (name, body) => fetch(`/save?name=out/${name}`, { method: 'POST', body });
  await log(`escena ${Math.round(performance.now() - t0)} ms`);
  if (still) {
    for (const t of (q.get('t') ?? '0.6,7,14').split(',').map(Number)) { const ms = await draw(t); await log(`${t}s: ${Math.round(ms)} ms, ${draw.info}`); await save(`toma-${tag}-${Math.round(t * (opt("fino", 0) ? 1000 : 10))}.webp`, await new Promise((r) => final.toBlob(r, 'image/webp', 0.92))); }
    return;
  }
  const [from, to] = [opt('from', 0) * FPS, opt('to', SECONDS) * FPS];
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() }); const src = new CanvasSource(final, { codec: 'avc', bitrate: 14e6, keyFrameInterval: 2, latencyMode: 'quality' }); output.addVideoTrack(src, { frameRate: FPS }); await output.start();
  for (let i = from; i < to; i++) { await draw(i / FPS); await src.add((i - from) / FPS, 1 / FPS); if (i % 15 === 0) await log(`cuadro ${i} · ${draw.info}`); }
  await output.finalize(); await save(`${to - from < SECONDS * FPS ? 'prueba' : 'punto-de-claridad'}-${tag}.mp4`, output.target.buffer);
}
addEventListener('unhandledrejection', (e) => log('promesa: ' + (e.reason?.stack ?? e.reason)));
run().then(() => fetch('/done'), async (e) => { await log(e.stack || String(e)); fetch('/done?error=1'); });
