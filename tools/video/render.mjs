// Renderiza los loops 3D con Chrome headless y los guarda en public/.
// Uso: pnpm render            (todo)
//      pnpm render hero,amor  (sólo esas escenas)
//      pnpm render --still    (un cuadro por escena, en tools/video/out)
//      pnpm render horizontal --mockup   (video de presentación; también vertical)
import { createServer } from 'vite';
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const here = import.meta.dirname;
const pub = path.resolve(here, '../../public');
const args = process.argv.slice(2);
const still = args.includes('--still');
const page = args.includes('--mockup') ? 'mockup.html' : '';
// Parámetros sueltos para probar la escena, por ejemplo: --q spp=32\&t=7
const extra = args.includes('--q') ? `&${args[args.indexOf('--q') + 1]}` : '';
const only = args.find((a) => !a.startsWith('--')) ?? '';
const chromePath = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const ALLOWED = /^(img|videos|out)\/[a-z0-9-]+\.(webp|mp4|webm)$/;

const body = async (req) => { const c = []; for await (const d of req) c.push(d); return Buffer.concat(c); };
let finish;
const done = new Promise((r) => (finish = r));

const server = await createServer({
  root: here, configFile: false, logLevel: 'error',
  server: { port: 5199, host: '127.0.0.1', watch: null, hmr: false },
  plugins: [{
    name: 'saver',
    configureServer(s) {
      s.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, 'http://x');
        if (url.pathname === '/save') {
          const name = url.searchParams.get('name') ?? '';
          if (!ALLOWED.test(name)) { res.statusCode = 400; return res.end(); }
          const file = path.join(name.startsWith('out/') ? here : pub, name);
          const data = await body(req);
          await mkdir(path.dirname(file), { recursive: true });
          await writeFile(file, data);
          console.log(name, `${Math.round(data.length / 1024)} KB`);
          return res.end();
        }
        if (url.pathname === '/log') { console.error((await body(req)).toString()); return res.end(); }
        if (url.pathname === '/done') { res.end(); return finish(url.searchParams.has('error') ? 1 : 0); }
        if (/^\/__pub\/img\/[a-z0-9-]+\.webp$/.test(url.pathname)) return res.end(await readFile(path.join(pub, url.pathname.slice(6))));
        if (/^\/__oidn\/[a-z_]+\.tza$/.test(url.pathname)) return res.end(await readFile(path.join(here, 'node_modules/oidn-weights', url.pathname.slice(8))).catch(() => readFile(path.join(here, 'node_modules/oidn-weights/weights', url.pathname.slice(8)))));
        if (url.pathname === '/font.woff2') return res.end(await readFile(path.resolve(here, '../../node_modules/@fontsource/bellefair/files/bellefair-latin-400-normal.woff2')));
        next();
      });
    },
  }],
});
await server.listen();
const port = server.httpServer.address().port;
const profile = await mkdtemp(path.join(tmpdir(), 'tarot-render-'));
const chrome = spawn(chromePath, ['--headless=new', `--user-data-dir=${profile}`, '--no-first-run', '--use-angle=metal', '--enable-gpu', '--enable-unsafe-webgpu', '--disable-background-timer-throttling', ...(process.env.DEBUG ? ['--enable-logging=stderr'] : []), `http://127.0.0.1:${port}/${page}?only=${only}&still=${still ? 1 : 0}${extra}`], { stdio: process.env.DEBUG ? 'inherit' : 'ignore' });
const limit = setTimeout(() => { console.error('Tiempo agotado'); finish(1); }, Number(process.env.LIMIT ?? 1200) * 1000);
const code = await done;
clearTimeout(limit);
const closed = new Promise((r) => chrome.once('exit', r));
chrome.kill();
await closed;
await server.close();
await rm(profile, { recursive: true, force: true, maxRetries: 5 });
process.exit(code);
