import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const ROOT = process.cwd();
const types = { '.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml' };
const srv = http.createServer((q,s)=>{let p=decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/'))p+='index.html'; const f=path.join(ROOT,p); if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);s.end();return;} s.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'}); s.end(fs.readFileSync(f));}).listen(8162,'127.0.0.1');
const b = await chromium.launch({ args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport:{width:1280,height:1100} });
const errs=[]; pg.on('pageerror',e=>errs.push(e.message.slice(0,160)));
await pg.goto('http://127.0.0.1:8162/calculo-3d/conservative-fields/');
await pg.waitForTimeout(2500);
for (const name of ['The vortex: curl 0, loop 2π', 'The vortex, a loop missing the origin', 'The inverse-distance field', 'Pure rotation']) {
  const chip = pg.locator('#c3-presets .la-chip', { hasText: name.slice(0, 22) });
  await chip.first().click();
  await pg.waitForTimeout(2200);
  const r = await pg.evaluate(() => Object.fromEntries(['c3-curl','c3-A','c3-B','c3-loop','c3-phi','c3-verdict'].map(id => [id, (document.getElementById(id).textContent||'').slice(0,150)])));
  console.log('---', name);
  for (const [k,v] of Object.entries(r)) console.log('   ', k+':', v);
  if (name.includes('vortex: curl')) await pg.screenshot({ path: '/home/claude/work/3d/shots/conservative-vortex.png' });
}
console.log('errors:', errs.length ? errs : 'none');
await b.close(); srv.close();
