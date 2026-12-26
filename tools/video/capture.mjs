// Graba la página navegándose sola, en computadora y en celular, como secuencias de JPG en out/pantallas/.
// La página corre en cámara lenta mientras se captura, así el resultado queda fluido a 30 fps.
// Uso: pnpm capture   (con el sitio andando en http://localhost:4329, o SITE=http://...)
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const SITE = process.env.SITE ?? 'http://localhost:4329';
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const RATE = 0.2;
const FPS = 30;
const out = path.join(import.meta.dirname, 'out/pantallas');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Reloj lento para todo el JavaScript de la página; los videos y las animaciones CSS se frenan aparte.
const SLOW = `(() => {
  const now = performance.now.bind(performance), t0 = now(), R = ${RATE};
  const slow = (t) => t0 + (t - t0) * R;
  performance.now = () => slow(now());
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) => raf((t) => f(slow(t)));
  const st = window.setTimeout.bind(window);
  window.setTimeout = (f, ms = 0, ...a) => st(f, ms / R, ...a);
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { this.defaultPlaybackRate = this.playbackRate = R; return play.call(this); };
})();`;

// scroll: [segundo, destino, corrimiento]; pointer: [segundo, selector o [x, y]]; clicks: [segundo, selector]
const SHOTS = {
  compu: {
    width: 1440, height: 900, scale: 1.5, seconds: 10.5,
    scroll: [[0, 0], [1.9, 0], [3.7, '#enfoque', 0], [5.1, '#enfoque', 0], [6.7, '#carta', -20], [10.5, '#carta', -20]],
    pointer: [[0, [820, 640]], [1.2, [700, 560]], [5, [760, 520]], [6.9, [620, 600]], [7.5, '#carta button:nth-of-type(2)'], [10.5, '#carta button:nth-of-type(2)']],
    clicks: [[7.75, '#carta button:nth-of-type(2)']],
  },
  celu: {
    width: 390, height: 794, scale: 2, seconds: 9, mobile: true,
    scroll: [[0, 0], [3.4, 0], [5.4, '#lecturas', 250], [6.4, '#lecturas', 250], [8.2, '#reservar', -10], [9, '#reservar', -10]],
    pointer: [], clicks: [[1.5, '[role=switch]']],
  },
};

const ease = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
const at = (keys, t) => {
  let i = 0;
  while (i < keys.length - 2 && t >= keys[i + 1][0]) i++;
  const [a, b] = [keys[i], keys[i + 1]];
  return [a[1], b[1], ease(Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))))];
};

async function shoot(name, shot) {
  const profile = await mkdtemp(path.join(tmpdir(), 'tarot-capture-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--use-angle=metal', '--enable-gpu', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
  const closed = new Promise((r) => chrome.once('exit', r));
  try {
    let port;
    for (let i = 0; i < 100 && !port; i++) { await sleep(100); port = (await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8').catch(() => '')).split('\n')[0]; }
    const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((p) => p.type === 'page');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((r) => ws.addEventListener('open', r));
    let id = 0;
    const waiting = new Map();
    ws.addEventListener('message', (e) => { const d = JSON.parse(e.data); const w = waiting.get(d.id); if (w) { waiting.delete(d.id); d.error ? w[1](new Error(d.error.message)) : w[0](d.result); } });
    const send = (method, params = {}) => new Promise((ok, no) => { waiting.set(++id, [ok, no]); ws.send(JSON.stringify({ id, method, params })); });
    const js = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };

    await send('Page.enable');
    await send('Animation.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: shot.width, height: shot.height, deviceScaleFactor: shot.scale, mobile: Boolean(shot.mobile) });
    if (shot.mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await send('Page.addScriptToEvaluateOnNewDocument', { source: SLOW });
    await send('Page.navigate', { url: SITE });
    await sleep(1500);
    // Recorrida previa para que carguen imágenes e interacciones diferidas.
    await js(`document.documentElement.style.scrollBehavior='auto'; scrollTo(0, 0); 1`);
    await sleep(9000);
    await send('Animation.setPlaybackRate', { playbackRate: RATE });

    const find = (sel) => js(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.y + scrollY]; })()`);
    const dir = path.join(out, name);
    await rm(dir, { recursive: true, force: true });
    await mkdir(dir, { recursive: true });
    const tops = {};
    for (const k of shot.scroll) if (typeof k[1] === 'string') { tops[k[1]] ??= (await js(`document.querySelector(${JSON.stringify(k[1])}).getBoundingClientRect().top + scrollY`)); k[1] = tops[k[1]] + k[2]; }

    const shots = [];
    const clicks = [...shot.clicks];
    const start = performance.now();
    for (let n = 0; ; n++) {
      const t = ((performance.now() - start) / 1000) * RATE;
      if (t > shot.seconds + 0.05) break;
      const [a, b, k] = at(shot.scroll, t);
      await js(`scrollTo(0, ${a + (b - a) * k}); 1`);
      let cursor = null;
      if (shot.pointer.length) {
        const [p, q, m] = at(shot.pointer, t);
        const P = typeof p === 'string' ? await find(p) : p;
        const Q = typeof q === 'string' ? await find(q) : q;
        cursor = [P[0] + (Q[0] - P[0]) * m, P[1] + (Q[1] - P[1]) * m];
        await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: cursor[0], y: cursor[1] });
      }
      if (clicks.length && t >= clicks[0][0]) {
        const [x, y] = await find(clicks.shift()[1]);
        const o = { x, y, button: 'left', clickCount: 1 };
        await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...o });
        await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...o });
        shot.tap = [t, x, y];
      }
      const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
      shots.push({ t, cursor, data });
    }
    // Pasa a 30 fps parejos con la captura más cercana a cada instante.
    const total = Math.round(shot.seconds * FPS);
    const cursors = [];
    for (let f = 0; f < total; f++) {
      const best = shots.reduce((x, y) => (Math.abs(y.t - f / FPS) < Math.abs(x.t - f / FPS) ? y : x));
      cursors.push(best.cursor);
      await writeFile(path.join(dir, `${f}.jpg`), Buffer.from(best.data, 'base64'));
    }
    await writeFile(path.join(dir, 'info.json'), JSON.stringify({ frames: total, width: shot.width, height: shot.height, cursors, tap: shot.tap ?? null }));
    console.log(name, `${shots.length} capturas, ${total} cuadros`);
    ws.close();
  } finally {
    chrome.kill();
    await closed;
    await rm(profile, { recursive: true, force: true, maxRetries: 5 });
  }
}

await Promise.all(Object.entries(SHOTS).map(([n, s]) => shoot(n, s)));
