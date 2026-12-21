// Explicit sync for the three standalone simulation repositories. Do not touch non-simulation pages.
import {readFileSync,writeFileSync} from 'node:fs';
const registry = JSON.parse(readFileSync(new URL('../data/registry.json',import.meta.url)));
const vendor = readFileSync(new URL('../shared/study-entry.js',import.meta.url),'utf8');
const sync = process.argv.includes('--sync');
let checked = 0;
function update(path,desired) {
  const url = new URL('../../'+path,import.meta.url);
  if (sync) writeFileSync(url,desired);
  else if (readFileSync(url,'utf8') !== desired) throw new Error('Out of sync '+path);
}
for (const repo of ['geoproof','physica','calculo']) {
  update(repo+'/study-entry.js',vendor);
  for (const item of registry.items.filter(i=>i.type==='simulation'&&i.source.repo===repo)) {
    const path=repo+'/'+item.source.file;
    let html=readFileSync(new URL('../../'+path,import.meta.url),'utf8');
    if (!html.includes('<!--/kv-strip-->')) throw new Error('Missing navigation '+path);
    html=html.replace(/<script defer src="study-entry\.js" data-study="[^"]+"><\/script>\r?\n?/g,'');
    const tag=`<script defer src="study-entry.js" data-study="${item.id}"></script>`;
    update(path,html.replace('<!--/kv-strip-->','<!--/kv-strip-->'+tag+'\n'));
    checked++;
  }
}
console.log(checked+' simulation links '+(sync?'installed':'verified'));
