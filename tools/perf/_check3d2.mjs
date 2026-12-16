import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const ROOT = process.cwd();
const types = { '.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.mp4':'video/mp4','.woff2':'font/woff2' };
const srv = http.createServer((q,s)=>{let p=decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/'))p+='index.html'; const f=path.join(ROOT,p); if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);s.end();return;} s.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'}); s.end(fs.readFileSync(f));}).listen(8161,'127.0.0.1');
const b = await chromium.launch({ args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
for (const slug of process.argv.slice(2)) {
  const pg = await b.newPage({ viewport:{width:1280,height:1100} });
  const errs=[]; pg.on('pageerror',e=>errs.push('uncaught: '+e.message.slice(0,160))); pg.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,160));});
  await pg.goto(`http://127.0.0.1:8161/calculo-3d/${slug}/`);
  await pg.waitForTimeout(3500);
  const read = await pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('#c3-curl,#c3-domain,#c3-phi,#c3-A,#c3-B,#c3-loop,#c3-fund,#c3-verdict,#c3-left,#c3-right,#c3-cmp,#c3-hyp,#c3-map-d')].map(e=>[e.id,(e.textContent||'').slice(0,190)])));
  console.log('===', slug); for (const [k,v] of Object.entries(read)) console.log('  ', k+':', v);
  console.log('   errors:', errs.length ? errs.slice(0,3) : 'none');
  await pg.screenshot({ path: `/home/claude/work/3d/shots/${slug}.png` });
  await pg.close();
}
await b.close(); srv.close();
