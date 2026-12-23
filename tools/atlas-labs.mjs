/* One versioned, same-origin lab interface for the four repositories. Public
   pages ship their own prompt. The runtime never needs a remote registry. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { languageFiles, languageHead, standalone, attachLanguage } from './languages.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const css='assets/kv/lab/workspace.css', js='assets/kv/lab/workspace.js';
const fingerprint=f=>'/'+f+'?v='+createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex').slice(0,10);
const links = [css,js].map(fingerprint);
const pattern=/<!--atlas-lab-->[\s\S]*?<!--\/atlas-lab-->\r?\n/g;

export function labHead(i) {
  const lesson={id:i.id,subject:i.subject,prompt:i.prompt,steps:i.activity?.[1],connection:i.connection,more:i.activity?.[5]};
  if(!lesson.prompt || !lesson.id) throw Error('Missing Atlas lesson '+i.id);
  const data=JSON.stringify(lesson).replaceAll('<','\\u003c');
  return `<!--atlas-lab--><link rel="stylesheet" href="${links[0]}">
<script type="application/json" id="aw-data">${data}</script>
<script defer src="${links[1]}"></script><!--/atlas-lab-->\n`;
}
export function attachLab(html,item) {
  const plain=html.replace(pattern,'');
  if(plain.split('</head>').length!==2) throw Error('Lab needs a single head '+item.id);
  return plain.replace('</head>',()=>labHead(item)+'</head>');
}
export function sync(check) {
  const source=fs.readFileSync(path.join(root,'study/index.html'),'utf8');
  const study=JSON.parse(source.match(/id="ks-data">([^<]+)<\/script>/)[1]);
  let total=0,changed=0;
  const hubs='assets/kv/lab/hubs.css';
  for (const site of ['geoproof','physica','calculo','uil']) {
    const dir=path.join(root,'..',site);
    const write=(file,bytes)=>{
      if (!file.startsWith(dir+path.sep)) throw Error('Invalid destination');
      if(fs.existsSync(file)&&fs.readFileSync(file).equals(Buffer.from(bytes))) return;
      if(check) throw Error('Outdated '+file);
      fs.mkdirSync(path.dirname(file),{recursive:true});
      fs.writeFileSync(file,bytes);changed++;
    };
    const home=(file,style)=>{
      const raw=fs.readFileSync(file,'utf8').replace(/<!--atlas-hub-->[\s\S]*?<!--\/atlas-hub-->\r?\n/g,'');
      const mark=text=>'<!--atlas-hub-->'+text+'<!--/atlas-hub-->\n';
      const title=site==='uil'?/<h1\b/:/<h1 id="hero-h"/;
      if(!title.test(raw)||!raw.includes('</head>'))throw Error('Unexpected hub markup '+file);
      const back=`<a class="aw-return aw-${site}" href="https://knovay.com/dashboard/">Knovay · My dashboard ↗</a>`;
      write(file,raw.replace('</head>',()=>mark(style+languageHead())+'</head>').replace(title,m=>mark(back)+m));
    };
    for(const asset of languageFiles) write(path.join(dir,asset),fs.readFileSync(path.join(root,asset)));
    for(const rel of standalone[site]) {
      const file=path.join(dir,rel);
      write(file,attachLanguage(fs.readFileSync(file,'utf8')));
    }
    if(site==='uil'){
      const style='<style>'+fs.readFileSync(path.join(root,'assets/kv/lab/contests.css'),'utf8')+'</style>';
      const files=[dir,...fs.readdirSync(dir,{withFileTypes:true}).filter(d=>d.isDirectory()&&!d.name.startsWith('.')).map(d=>path.join(dir,d.name))]
        .map(d=>path.join(d,'index.html')).filter(f=>fs.existsSync(f)&&fs.readFileSync(f,'utf8').includes('<header class="band head">'));
      for(const file of files)home(file,style);
      console.log('UIL practice pages',files.length);
      continue;
    }
    for(const asset of [css,js,hubs,'assets/kv/fonts/source-sans-3-var.woff2','assets/kv/fonts/OFL-SourceSans3.txt','assets/kv/atlas/subjects.webp']) {
      write(path.join(dir,asset),fs.readFileSync(path.join(root,asset)));
    }
    const pages=fs.readdirSync(dir).filter(f=>f.endsWith('.html')&&fs.readFileSync(path.join(dir,f),'utf8').includes('<section class="lh-hero"'));
    for(const name of pages)home(path.join(dir,name),`<link rel="stylesheet" href="${fingerprint(hubs)}">`);
    console.log(site,'hubs',pages.length);
    const group=study.filter(i=>new URL(i.url).hostname===site+'.knovay.com');
    for(const item of group) {
      const file=path.join(dir,decodeURIComponent(new URL(item.url).pathname));
      const html=fs.readFileSync(file,'utf8');
      if(!html.includes('data-study="'+item.id+'"'))throw Error('Wrong study target '+item.id);
      write(file,attachLanguage(attachLab(html,item)));total++;
    }
    console.log(site,group.length);
  }
  console.log(total,'external labs checked,',changed,'files written');
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))sync(!process.argv.includes('--write'));
