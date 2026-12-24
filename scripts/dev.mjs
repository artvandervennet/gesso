// One command to work on Gesso: serves the docs page, rebuilds what you change, reloads the browser.
// Usage: node scripts/dev.mjs   (npm run dev), then open the address it prints
//
// - A change in src/ builds components/ and css/decor.css again (build-components.mjs, build-decor.mjs).
// - A change in tokens/ builds the tokens again, and then the components.
// - After that, and after a change to index.html, css/ or js/, every open page reloads.
// - Nothing is cached, so a reload always shows what is on disk.
//
// The page is told to reload over a connection it keeps open to this server. The script that
// does it (scripts/dev-reload.js) is added to each HTML page as it is served: it is in no file
// of the site, so the site that is released never has it.
//
// PORT sets the port (default 8080). When it is taken, the next free one is used.
import { createServer } from 'node:http';
import { connect } from 'node:net';
import { watch, createReadStream, readFileSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, normalize, sep } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.pdf': 'application/pdf',
  '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8',
};
const RELOAD = '/__dev/reload.js', EVENTS = '/__dev/events';

// the pages that are open, each waiting to be told to reload
const pages = new Set();
const reload = () => { for (const page of pages) page.write('data: reload\n\n'); };

const run = (script) => spawnSync(process.execPath, [join(here, script)], { stdio: 'inherit' }).status === 0;

const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  if (path === EVENTS) {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
    res.write('\n');
    pages.add(res);
    req.on('close', () => pages.delete(res));
    return;
  }
  let file = path === RELOAD ? join(here, 'dev-reload.js') : normalize(join(root, path));
  // nothing outside the repository is served
  if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403).end('Forbidden'); return; }
  try {
    if (statSync(file).isDirectory()) file = join(file, 'index.html');
    statSync(file);
  } catch { res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found'); return; }
  const type = TYPES[extname(file)] ?? 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  if (extname(file) === '.html') {
    const html = readFileSync(file, 'utf8');
    const tag = `<script src="${RELOAD}"></script>\n`;
    res.end(html.includes('</body>') ? html.replace('</body>', `${tag}</body>`) : html + tag);
  } else createReadStream(file).pipe(res);
});

// Saving a file often makes several changes at once, so wait a moment and handle them together.
let waiting = null;
const changed = new Set();
const settle = () => {
  const paths = [...changed];
  changed.clear();
  let ok = true;
  if (paths.some((p) => p.startsWith(`tokens${sep}`))) ok = run('build-tokens.mjs') && run('build-components.mjs');
  else if (paths.some((p) => p.startsWith(`src${sep}`))) ok = run('build-components.mjs') && run('build-decor.mjs');
  // a build that failed has said why: the page keeps what it had
  if (ok) reload();
};
const WATCHED = ['src', 'tokens', 'css', 'js'].map((dir) => `${dir}${sep}`);
// css/core.css, css/tokens.css and css/themes/ are written by the tokens build, which reloads when it is done
const BUILT = [`css${sep}core.css`, `css${sep}tokens.css`, `css${sep}themes${sep}`];
watch(root, { recursive: true }, (event, path) => {
  if (!path) return;
  if (path !== 'index.html' && !WATCHED.some((dir) => path.startsWith(dir))) return;
  if (BUILT.some((built) => path.startsWith(built))) return;
  changed.add(path);
  clearTimeout(waiting);
  waiting = setTimeout(settle, 60);
});

// Whether something answers on a port already. Asking is the only sure way: another server
// (python's, from "npm run docs") can hold the port on other addresses of this machine, and
// then listening here works and the browser still ends up at that one.
const answers = (port, host) => new Promise((resolve) => {
  const socket = connect({ port, host });
  socket.once('connect', () => { socket.destroy(); resolve(true); });
  socket.once('error', () => resolve(false));
});
const taken = async (port) => (await answers(port, '127.0.0.1')) || (await answers(port, '::1'));

run('build-components.mjs');
let port = Number(process.env.PORT) || 8080;
while (await taken(port)) port++;
server.listen(port, '127.0.0.1', () => console.log(`\nGesso docs: http://localhost:${port}\nSave a file in src/, css/, js/ or tokens/, or index.html, and the page reloads. Ctrl+C stops.\n`));
