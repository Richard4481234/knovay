/* Atlas controls occupy a separate row. Never move the drawing, its input
   controls or live regions. Standalone navigation stays out of embeds. */
(function () {
  'use strict';
  const root=document.documentElement, doc=document;
  const meta=doc.getElementById('aw-data');
  if(!meta) return;
  const info=JSON.parse(meta.textContent);
  const subject=info.id.split('/')[0];
  if (window.self!==window.top||root.matches('.kv-embed,.ks-embedded,.gp-embed')||
      new URLSearchParams(location.search).has('embed')) return;
  root.dataset.aw=subject;
  const local=doc.querySelector('.la-page[data-explorer] .kv-pagehead .kv-wrap');
  const head=local||doc.querySelector('.proof-header,body.kv-experiment > header:has(h1),body.kv-calculus > .head');
  if(!head||doc.querySelector('#aw-space'))return;
  const el=(tag,cls,txt)=>{
    const node=doc.createElement(tag);
    if(cls)node.className=cls;
    if(txt)node.textContent=txt;
    return node;
  };
  const host=local?'':'https://knovay.com';
  const tools=el('div','aw-space'),bar=el('div','aw-bar');
  tools.id='aw-space';
  bar.setAttribute('role','group');bar.setAttribute('aria-label','Lab tools');
  head.classList.add('aw-head');
  const symbols={
    guide:'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
    map:'M3 6L9 3L15 6L21 3V18L15 21L9 18L3 21ZM9 3V18M15 6V21',
    focus:'M4 20V5H20V20ZM9 5V20',
    full:'M4 10V4H10M14 4H20V10M4 14V20H10M14 20H20V14'
  };
  function action(key,name,href) {
    const c=el(href?'a':'button','aw-'+key);
    if(href)c.href=href;
    else c.type='button';
    const icon=doc.createElementNS('http://www.w3.org/2000/svg','svg');
    icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');
    const path=doc.createElementNS(icon.namespaceURI,'path');
    path.setAttribute('d',symbols[key]);icon.append(path);
    c.append(icon,el('span','',name));bar.append(c);
    return c;
  }
  const guide=action('guide','Guide');
  const learn=local?.querySelector('a.ks-open')||el('a','','Study & compare');
  if(!local){
    learn.href=host+'/study/?lab='+info.id+'&mode=learn';
    if(info.id==='physica/projectile')learn.addEventListener('click',()=>{
      if(typeof window.knovayLaunchState==='function')learn.hash='left='+window.knovayLaunchState();
    });
  }
  learn.classList.add('aw-study');bar.append(learn);
  action('map','Learning map',host+'/dashboard/?lab='+info.id+'#map');
  const focus=action('focus','Focus');
  const canFull=doc.fullscreenEnabled&&root.requestFullscreen;
  const full=canFull?action('full','Full screen'):null;
  const panel=el('section','aw-guide-panel');panel.id='aw-help';
  const lead=el('div');lead.append(el('strong','',info.subject),el('p','',info.prompt));
  const steps=el('ol');
  for(const instruction of info.steps||[
    'Predict what will change. Record the starting values or draw the initial figure.',
    'Vary one input, then compare the result with your prediction. What stayed the same?'
  ])steps.append(el('li','',instruction));
  panel.append(lead,steps);
  if(info.more||info.connection)panel.append(el('p','aw-extension',info.more||info.connection));
  panel.setAttribute('aria-label','Investigation guide');
  const status=el('span','aw-status');status.setAttribute('role','status');
  tools.append(bar,panel,status);
  if(local)head.append(tools);else head.after(tools);
  guide.setAttribute('aria-controls',panel.id);
  function showGuide(show){
    panel.hidden=!show;guide.setAttribute('aria-expanded',String(show));
  }
  showGuide(false);
  guide.onclick=()=>showGuide(panel.hidden);
  function setFocus(active){
    root.classList.toggle('aw-focus-mode',active);
    focus.setAttribute('aria-pressed',String(active));
    focus.lastChild.textContent=active?'Exit focus':'Focus';
    tools.scrollIntoView({block:'start',behavior:'instant'});
    window.dispatchEvent(new Event('resize'));
  }
  focus.setAttribute('aria-pressed','false');
  focus.onclick=()=>setFocus(!root.classList.contains('aw-focus-mode'));
  if(full){
    const sync=()=>{
      const active=doc.fullscreenElement===root;
      full.setAttribute('aria-pressed',String(active));
      full.lastChild.textContent=active?'Exit full screen':'Full screen';
      if(!doc.fullscreenElement||active)window.dispatchEvent(new Event('resize'));
    };
    full.onclick=async()=>{
      status.textContent='';
      try{
        if(doc.fullscreenElement===root)await doc.exitFullscreen();
        else await root.requestFullscreen();
      }catch{status.textContent='This browser blocked full screen. Use Focus to hide site navigation.'}
    };
    doc.addEventListener('fullscreenchange',sync);
    full.setAttribute('aria-pressed','false');
  }
  doc.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||event.defaultPrevented||doc.fullscreenElement||doc.querySelector('dialog[open]'))return;
    if(!panel.hidden){showGuide(false);guide.focus();}
    else if(root.classList.contains('aw-focus-mode')){setFocus(false);focus.focus();}
  });
})();
