// Serve a staging build (tools/staging/build.mjs) on one port for all five hosts, the way GitHub Pages serves
// them: by Host header, directory index.html, folder redirects, the site's own 404.html. No dependencies.
//
//   node tools/staging/serve.mjs [--dir .cache/staging] [--port 8080] [--bind 0.0.0.0]
//   then open http://knovay.localhost:8080/  (browsers resolve *.localhost to this computer)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json', '.pdf': 'application/pdf', '.mp3': 'audio/mpeg' };

export function createServer(dir) {
  const map = JSON.parse(fs.readFileSync(path.join(dir, 'hosts.json'), 'utf8'));
  const byHost = {};
  for (const [prod, v] of Object.entries(map)) byHost[new URL(v.origin).host] = path.join(dir, prod);
  return http.createServer((req, res) => {
    const root = byHost[req.headers.host];
    if (!root) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end(`Unknown staging host ${req.headers.host}. Try ${Object.keys(byHost)[0]}`); }
    const u = new URL(req.url, 'http://x');
    let p = decodeURIComponent(u.pathname), fp = path.normalize(path.join(root, p));
    if (!fp.startsWith(root)) { res.writeHead(403); return res.end('Forbidden'); }
    if (fs.existsSync(fp) && fs.statSync(fp).isDirectory()) {
      if (!p.endsWith('/')) { res.writeHead(301, { location: u.pathname + '/' + u.search }); return res.end(); }
      fp = path.join(fp, 'index.html');
    }
    if (!fs.existsSync(fp) && fs.existsSync(fp + '.html')) fp += '.html';   // GitHub Pages serves /privacy as /privacy.html
    // CORS: lab pages import the Firebase stand-in from the knovay host as ES modules (GitHub Pages sends the same header).
    const headers = { 'x-robots-tag': 'noindex, nofollow', 'cache-control': 'no-store', 'access-control-allow-origin': '*' };
    if (!fs.existsSync(fp)) {
      const nf = path.join(root, '404.html');
      res.writeHead(404, { ...headers, 'content-type': 'text/html; charset=utf-8' });
      return res.end(fs.existsSync(nf) ? fs.readFileSync(nf) : 'Not found');
    }
    res.writeHead(200, { ...headers, 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(fp).pipe(res);
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = path.resolve(arg('--dir', path.join(ROOT, '.cache/staging')));
  const port = +arg('--port', 8080);
  if (!fs.existsSync(path.join(dir, 'hosts.json'))) { console.error(`No staging build in ${dir}. Run: node tools/staging/build.mjs --port ${port}`); process.exit(1); }
  // --bind 0.0.0.0 lets other devices on your network (a phone) reach it; the default is this computer only.
  const bind = arg('--bind', '127.0.0.1');
  const map = JSON.parse(fs.readFileSync(path.join(dir, 'hosts.json'), 'utf8'));
  // every port named in the build's host map (a --lan build uses one port per site), else --port
  const ports = [...new Set(Object.values(map).map((v) => { const u = new URL(v.origin); return +(u.port || (u.protocol === 'https:' ? 443 : 80)); }))];
  const listen = ports.every((p) => p >= 1024) ? ports : [port];
  const server = createServer(dir);
  let ready = 0;
  for (const p of listen) {
    const s = listen.length === 1 ? server : http.createServer((req, res) => server.emit('request', req, res));
    s.listen(p, bind, () => {
      if (++ready < listen.length) return;
      console.log(`Knovay staging copy (test data only), listening on ${bind} port(s) ${listen.join(', ')}:`);
      for (const v of Object.values(map)) console.log('  ' + v.origin + '/');
    });
  }
}
