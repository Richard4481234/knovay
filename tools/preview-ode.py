"""Build a portable, offline review of the Calculo differential equations pages from local source."""
from pathlib import Path
import base64
import json
import posixpath
import re
import sys

root = Path(__file__).resolve().parents[1]
assets = root/'assets/kv'
lab = json.loads((root/'content/calculo-ode/lab.json').read_text(encoding='utf8'))
files = {}
visiting = set()
# Local ES module specifiers only. A dependency is added before its importer.
dependency = re.compile(r"""(?:from\s*|import\s*(?:\(\s*)?)['"](\.{1,2}/[^'"]+\.js(?:\?v=[a-f0-9]{10})?)['"]""")


def collect(path):
    if path in files:
        return
    if path in visiting or path.startswith('../'):
        raise ValueError(path)
    visiting.add(path)
    src=(assets/path).read_text(encoding='utf8')

    def rewrite(match):
        # The offline file embeds the current bytes. Drop only the matched cache fingerprint.
        name=posixpath.normpath(posixpath.join(posixpath.dirname(path),match.group(1).partition('?')[0]))
        collect(name)
        return match.group(0).replace(match.group(1),'@module/'+name+'@')

    if path=='learn/runtime.js':
        # Include only the three lesson modules selected by this lab.
        choices=','.join(k+":()=>import('./sims/"+k+".js')" for k in lab['pages']['lessonSims'])
        src=src[:src.index('const SIM_MODULES =')]+ 'const SIM_MODULES = {'+choices+'};'+src[src.index('const $ ='):]
        src=src.replace("location.hash.slice(1)", "(location.hash.split('/')[1]||'')")
        src=src.replace("history.replaceState(null, '', '#' + target.dataset.stage)",
                        "history.replaceState(null, '', location.hash.split('/')[0]+'/'+target.dataset.stage)")
    if path=='ode/systems.js':
        src=src.replace("link('/linear-algebra/", "link('https://knovay.com/linear-algebra/")
    src=dependency.sub(rewrite,src)
    if path=='calc3d/jobs.js':
        # file URLs can start classic workers even where direct module workers fail.
        src=src.replace("new Worker(url, { type: 'module' })", "new Worker(url)")
    if path=='ode/explorer.js':
        src=src.replace("new URL('./worker.js',import.meta.url)", "'@module/ode/worker.js@'")
        src=src.replace('../$'+'{slug}/', '#e$'+'{i+1}')
    files[path]=src
    visiting.remove(path)


def embed(obj):
    return json.dumps(obj,ensure_ascii=False).replace('<',r'\u003c')


collect('ode/worker.js')
collect('ode/explorer.js')
collect('ode/pathway.js')
collect('ode/activity.js')

def section(path):
    data=(root/path/'index.html').read_text(encoding='utf8')
    return data.split('<main id="main">',1)[1].split('</main>',1)[0]

prefix='/dev' if lab['pages']['visibility']=='development' else ''
base=prefix+lab['path']
hub=section(base.strip('/'))
# External navigation is available in the full website preview only.
hub=re.sub(r'<nav class="ks-ways".*?</nav>', '', hub, flags=re.S)
hub=re.sub(r'<p><a href="/subjects/.*?</p>', '', hub)
for thumb in set(re.findall(r'src="(/assets/kv/thumbs/[^"]+)"',hub)):
    data=base64.b64encode((root/thumb[1:]).read_bytes()).decode()
    hub=hub.replace(thumb,'data:image/svg+xml;base64,'+data)
lessons=[p['lesson'] for p in lab['pathway'] if p.get('lesson')]
lesson_pages=[section((prefix+'/learn/'+slug).strip('/')) for slug in lessons]

css='\n'.join((root/rel).read_text(encoding='utf8') for rel in ['assets/kv/kv.css','assets/kv/learn/learn.css',*lab['pages']['styles']])
for f in (assets/'fonts').glob('*.woff2'):
    css=css.replace('fonts/'+f.name,'data:font/woff2;base64,'+base64.b64encode(f.read_bytes()).decode())
licenses='\n'.join(p.read_text(encoding='utf8') for p in sorted([*(assets/'fonts').glob('OFL*.txt'),*(assets/'vendor').glob('*/LICENSE')]))
logo=(root/'logo-reversed.svg').read_text(encoding='utf8')
html="""<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob:; style-src 'unsafe-inline'; img-src data:; font-src data:; worker-src blob:; base-uri 'none'; form-action 'none'">
<title>Calculo · Differential equations</title><style>""" + css + """
.ode-bar{background:#0b1f3a;color:white}
.ode-bar .kv-wrap{height:56px;display:flex;gap:12px;align-items:center}
.ode-bar a{color:white;font-size:1rem;margin-left:auto;font-weight:650}.ode-bar svg{width:32px;height:32px}.ode-bar b{font-size:1.28rem}
.ode-bar span{margin-left:auto;font-size:1rem}.ode{padding-bottom:36px}
@media(max-width:420px){.ode-bar span{font-size:.87rem}}
</style></head><body><header class="ode-bar"><div class="kv-wrap">""" + logo + """
<b>Knovay</b><a href="#path">Pathway &amp; activities</a></div></header>
<main class="la-page" data-product="calculo"><div class="kv-pagehead"><div class="kv-wrap">
<p class="la-eyebrow">Differential equations · Knovay 2.6 RC</p><h1></h1><p class="kv-lede"></p></div></div>
<section class="kv-wrap ode" aria-label="Interactive equation"><p>Opening the explorer…</p>
<noscript>Enable JavaScript to run the interactive preview.</noscript></section></main>
<script type="application/json" id="licenses">""" + embed(licenses) + """</script>
<script type="module">
const examples="""+embed(lab['explorers'])+""";
const modules="""+embed(files)+""";
const route=location.hash.split('/')[0];
const lessons="""+embed(lessons)+""";
const page=document.querySelector('main');
const a=lessons.findIndex((_,n)=>route==='#a'+(n+1));
const base="""+embed(base)+""", prefix="""+embed(prefix)+""";
const links=new Map([['/','#path'],[base,'#path']]);
examples.forEach((e,n)=>links.set(base+e.slug+'/','#e'+(n+1)));
lessons.forEach((slug,n)=>links.set(prefix+'/learn/'+slug+'/','#a'+(n+1)));
let entry='ode/explorer.js';
if(route==='#path'||a>=0){
  entry=a>=0?'ode/activity.js':'ode/pathway.js';
  page.className='';
  page.innerHTML=a>=0?("""+embed(lesson_pages)+""")[a]:"""+embed(hub)+""";
  document.title=page.querySelector('h1').textContent+' · Calculo';
  for(const x of page.querySelectorAll('a[href]')){
    const u=x.getAttribute('href').replace('https://knovay.com','');
    if(!links.has(u))continue;
    if(x.closest('.la-step-go')&&links.get(u).startsWith('#e'))x.closest('.la-step').dataset.slug=u.split('/').at(-2);
    x.setAttribute('href',links.get(u));
  }
}else{
  const i=examples.findIndex((_,n)=>route==='#e'+(n+1));
  const index=i<0?0:i, e=examples[index];
  page.dataset.explorer=e.slug;
  document.querySelector('h1').textContent=e.title;
  document.querySelector('.kv-lede').textContent=e.lede;
  document.title=e.title+' · Calculo';
  document.querySelector('.ode').dataset.ode='e'+(index+1);
}
window.addEventListener('hashchange',()=>{ if(route!==location.hash.split('/')[0]){window.scrollTo(0,0); location.reload();} });
// Each realm makes its own URLs. Local files can have an opaque origin,
// so a worker cannot necessarily import URLs that belong to the window.
function makeUrls(sources,windowSide=false) {
  const urls={};
  for (const [name,source] of Object.entries(sources)) {
    const js=windowSide && name==='ode/worker.js' ? source : source.replace(/@module\\/(.*?)@/g,(_,dep)=>{
      if(!urls[dep])throw Error('Missing module '+dep);
      return urls[dep];
    });
    urls[name]=URL.createObjectURL(new Blob([js],{type:'text/javascript'}));
  }
  return urls;
}
async function startWorker(sources) {
  const queued=[];
  self.onmessage=e=>queued.push(e);
  const urls=makeUrls(sources);
  await import(urls['ode/worker.js']);
  for(const e of queued)self.onmessage(e);
}
try {
  const workerSources={};
  for(const name of Object.keys(modules)){
    workerSources[name]=modules[name];
    if(name==='ode/worker.js')break;
  }
  modules['ode/worker.js']=makeUrls.toString()+'\\n('+startWorker.toString()+')('+JSON.stringify(workerSources)+').catch(err=>setTimeout(()=>{throw err}));';
  const urls=makeUrls(modules,true);
  await import(urls[entry]);
} catch(e) {
  (document.querySelector('.ode')||page).textContent='This viewer cannot run the interactive file. Open the downloaded HTML in a full browser or use the local launcher in the ZIP.';
  console.error(e);
}
</script></body></html>
"""
if len(sys.argv)!=2:
    raise SystemExit('Pass an output HTML path.')
Path(sys.argv[1]).write_text(html, encoding='utf8')
