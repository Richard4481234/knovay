// Offline cross-repo smoke test. Run after build.mjs and atlas-labs.mjs.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const labs=JSON.parse(fs.readFileSync(path.join(root,'study/index.html'),'utf8').match(/id="ks-data">([^<]+)<\/script>/)[1]);
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg'};
const subset=process.argv.slice(2);
(async()=>{
 const browser=await chromium.launch({channel:process.env.ATLAS_BROWSER||undefined});
 let failed=0,total=0;
 try {
  const context=await browser.newContext({reducedMotion:'reduce',serviceWorkers:'block'});
  await context.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(!/^(?:(physica|geoproof|calculo)\.)?knovay\.com$/.test(u.hostname))return r.abort();
    const dir=path.join(root,'..',u.hostname.split('.')[0]);
    let f=path.join(dir,decodeURIComponent(u.pathname));
    if(!f.startsWith(dir+path.sep))return r.abort();
    if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
    if(!fs.existsSync(f))return r.fulfill({status:404});
    return r.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'});
  });
  for (const {id,url} of labs) {
    if(subset.length&&!subset.some(prefix=>id.startsWith(prefix)))continue;
    total++;
    const errors=new Set(),page=await context.newPage();
    page.on('pageerror',e=>errors.add(e.message.slice(0,120)));
    page.setDefaultTimeout(16000);
    try{
      await page.setViewportSize({width:1440,height:900});
      await page.goto(url,{waitUntil:'domcontentloaded'});
      for(const width of [1440,360]){
        if(width===360)await page.setViewportSize({width,height:800});
        const results=await page.evaluate(async id=>{
          await document.fonts.ready;
          const frame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
          await frame();
          const issues=[],q=s=>document.querySelector('#aw-space '+s);
          if(document.querySelectorAll('#aw-space').length!==1)return ['toolbar missing'];
          const check=state=>{
            const d=document.documentElement,over=d.scrollWidth-d.clientWidth;
            if(over>1)issues.push(state+' overflow '+over);
          };
          check('initial');
          const focus=q('.aw-focus'),guide=q('.aw-guide'),panel=q('#aw-help'),study=q('.aw-study'),map=q('.aw-map');
          if(!map.href.endsWith('?lab='+id+'#map')||!study.href.includes('lab='+id))issues.push('wrong link');
          const c=getComputedStyle(focus);
          if(c.color===c.backgroundColor||!focus.offsetWidth||!guide.offsetWidth||!study.offsetWidth)issues.push('invisible tools');
          const menu=document.getElementById('kv-language');
          if(!menu?.offsetWidth)issues.push('missing language switch');
          else {
            for(const [code,caption] of [['es','Guía'],['zh','指南'],['fr','Guide'],['pt','Guia'],['de','Anleitung'],['ja','ガイド'],['en','Guide']]){
              menu.value=code;
              menu.dispatchEvent(new Event('change',{bubbles:true}));
              await frame();
              if(menu.value!==code||document.documentElement.lang.split('-')[0]!==code||guide.textContent.trim()!==caption)issues.push(code+' toolbar');
              check(code);
            }
          }
          guide.click();
          if(guide.getAttribute('aria-expanded')!=='true'||!panel.offsetHeight||!panel.textContent.trim())issues.push('empty guide');
          check('guide');guide.click();focus.click();await frame();
          if(!panel.hidden||focus.getAttribute('aria-pressed')!=='true')issues.push('focus state');
          check('focus');focus.click();
          if(document.documentElement.classList.contains('aw-focus-mode'))issues.push('focus stuck');
          return issues;
        },id);
        for(const msg of results)errors.add(width+' '+msg);
      }
    }catch(e){errors.add(e.message.slice(0,180))}
    await page.close();
    if(errors.size){failed++;console.log('FAIL',id,...errors)}
    else if(total%10===0)console.log('Checked',total);
  }
 }finally{await browser.close()}
 console.log({total,failed});
 if(failed||!total)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
