/* UI language is a display preference. Never replace the component that owns
   an input, parse translated HTML, reload a lab, or store page content. */
(function () {
  'use strict';
  if (window.KvI18n || !window.KvMessages) return;
  const root=document.documentElement, catalog=window.KvMessages;
  const names={en:'English',es:'Español',zh:'简体中文'};
  const tags={en:'en',es:'es',zh:'zh-Hans'};
  const labels={en:'Language',es:'Idioma',zh:'语言'};
  const valid=x=>typeof x==='string' && Object.hasOwn(names,x);
  const key='kv_lang', embedded=window.self!==window.top;
  const trusted=/^https:\/\/(?:(?:www|calculo|geoproof|physica|uil)\.)?knovay\.com$/;
  const own=origin=>trusted.test(origin) || (origin!=='null' && origin===location.origin);
  const tidy=s=>s.trim().replace(/\s+/g,' ');
  const byKey=new Map(Object.entries(catalog));
  const folded=new Map([...byKey].map(([k,v])=>[k.toLowerCase(),v]));
  const lookup=k=>byKey.get(k) || folded.get(k.toLowerCase());
  // Search aliases are independent of the current UI language. Include common
  // Chinese suffixes so e.g. 运动 also finds 抛体运动.
  function aliases(...keys){
    return keys.flatMap(k=>{
      const pair=k && lookup(k);
      if(!pair)return [];
      const chinese=pair[1].match(/[\u3400-\u9fff]+/g)||[];
      return pair.concat(chinese.flatMap(s=>Array.from({length:s.length-2>0?s.length-2:0},(_,i)=>s.slice(i+1))));
    }).join(' ');
  }
  function read(){
    try {
      const x=document.cookie.match(/(?:^|;\s*)kv_lang=(en|es|zh)(?:;|$)/);
      if(x)return x[1];
    }catch{}
    try {const x=localStorage.getItem(key); if(valid(x))return x;}catch{}
    return 'en';
  }
  function remember(code){
    try {localStorage.setItem(key,code);}catch{}
    try {
      if(/^https?:$/.test(location.protocol))
        document.cookie=key+'='+code+'; Path=/; Max-Age=31536000; SameSite=Lax'+
          (trusted.test(location.origin)?'; Domain=knovay.com':'')+(location.protocol==='https:'?'; Secure':'');
    }catch{}
  }
  let lang=read();
  const units={labs:['laboratorios','个实验'],games:['juegos','个游戏'],categories:['categorías','个类别'],
    explorers:['exploradores','个探究工具'],experiments:['experimentos','个实验'],resources:['recursos','项资源'],
    'guided activities':['actividades guiadas','个引导活动'],'contest categories':['categorías de concurso','个竞赛类别'],
    simulations:['simulaciones','个模拟'],lessons:['lecciones','节课'],topics:['temas','个主题'],activities:['actividades','个活动']};
  function phrase(s,depth=0){
    if(!s || lang==='en' || depth>4)return s;
    const index=lang==='es'?0:1;
    const direct=lookup(s);
    if(direct)return direct[index];
    let m=s.match(/^(\d+) ([a-z ]+)$/);
    if(m && Object.hasOwn(units,m[2]))return m[1]+(index?'':' ')+units[m[2]][index];
    m=s.match(/^([\d,]+) (questions|problems|sentences|puzzles) from (\d+) tests,$/);
    if(m){
      const unit={questions:['preguntas','道题'],problems:['problemas','道题'],sentences:['oraciones','个句子'],puzzles:['acertijos','道谜题']}[m[2]][index];
      return index?'共 '+m[1]+' '+unit+'，来自 '+m[3]+' 套试卷，':m[1]+' '+unit+' de '+m[3]+' exámenes,';
    }
    m=s.match(/^, plus ([\d,]+) for$/);
    if(m)return index?'，另有 '+m[1]+' 道题供':', más '+m[1]+' del período';
    m=s.match(/^Stage (\d+) of (\d+): (.+)$/);
    if(m)return (index?'第 '+m[1]+' 步，共 '+m[2]+' 步':'Etapa '+m[1]+' de '+m[2])+' · '+phrase(m[3],1);
    m=s.match(/^See all (\d+) results with filters$/);
    if(m)return index?'筛选全部 '+m[1]+' 条结果':'Filtrar los '+m[1]+' resultados';
    m=s.match(/^(\d+) results? for “(.*)”\.$/);
    if(m)return index?'“'+m[2]+'”的搜索结果共 '+m[1]+' 条':m[1]+(m[1]==='1'?' resultado':' resultados')+' para “'+m[2]+'”.';
    m=s.match(/^(Yes!|Try both shots\.) Both travel ([\d.]+) m\. The steeper shot stays in the air longer\.$/);
    if(m)return index?(m[1]==='Yes!'?'答对了！':'两种发射都试试。')+'两者的射程都是 '+m[2]+' 米。发射角大的那个在空中停留更久。':
      (m[1]==='Yes!'?'¡Sí! ':'Prueba ambos. ')+'Los dos recorren '+m[2]+' m. El de mayor ángulo pasa más tiempo en el aire.';
    m=s.match(/^(.+), (introductory|intermediate|advanced), about (\d+) minutes$/);
    if(m)return phrase(m[1])+' · '+phrase(m[2])+' · '+(index?'约 '+m[3]+' 分钟':'unos '+m[3]+' minutos');
    m=s.match(/^([0-9]+) min$/);
    if(m && index)return m[1]+' 分钟';
    m=s.match(/^(.+) field page$/);
    if(m)return (index?'':'Área de ')+phrase(m[1])+(index?'专题':'');
    m=s.match(/^⏱ Speed (.*)$/);
    if(m)return (index?'⏱ 速度 ':'⏱ Velocidad ')+m[1];
    if(/^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday), [A-Za-z]+ \d+$/.test(s)){
      const options={weekday:'long',month:'long',day:'numeric'};
      const date=new Date();
      if(s===date.toLocaleDateString('en-US',options))return date.toLocaleDateString(tags[lang],options);
    }
    m=s.match(/^(\d+ explorers) and (\d+ guided activities)$/);
    if(m)return phrase(m[1])+(index?'和':' y ')+phrase(m[2]);
    m=s.match(/^(?:Showing )(\d+) resources?\.$/);
    if(m)return index?'显示 '+m[1]+' 项资源。':'Se muestran '+m[1]+' recursos.';
    m=s.match(/^(.+?) \((\d+)\)$/);
    if(m)return phrase(m[1],depth+1)+' ('+m[2]+')';
    for(const sep of [' | ',' · ',' — ',' • ',' / ']){
      if(s.includes(sep))return s.split(sep).map(x=>phrase(x,depth+1)).join(sep);
    }
    m=s.match(/^(Examples from|Related to|Center map on|Study|Start here|Open|Back to|Explore|Knovay GeoProof —) (.+)$/);
    if(m)return phrase(m[1],depth+1)+(index?'':' ')+phrase(m[2],depth+1);
    m=s.match(/^([←→↗↙↓↑★☆✓+−:▶·•\s]*)(.+?)([←→↗↙↓↑•·\s]*)$/);
    if(m && (m[1]||m[3]))return m[1]+phrase(m[2],depth+1)+m[3];
    if(s.endsWith(' explorer') && lookup(s.slice(0,-9)))return phrase(s.slice(0,-9),depth+1);
    return s;
  }
  function translate(s){
    if(lang==='en' || !s)return s;
    const k=tidy(s),v=phrase(k);
    return v===k?s:s.replace(s.trim(),()=>v);
  }
  const skip='script,style,template,textarea,input,code,pre,kbd,samp,math,svg,canvas,.katex,mjx-container,[translate="no"],[contenteditable]:not([contenteditable="false"]),[data-no-translate],.ks-note,.ks-custom p,[data-q],.kv-recent,.ks-measurements,.kv-lang';
  const attrs=['aria-label','placeholder','title','alt','aria-description'];
  const saved=new WeakMap();
  function paint(node,attr){
    const raw=attr?node.getAttribute(attr):node.data;
    if(!raw || (!saved.has(node) && !/[a-zA-Z]{2}/.test(raw)))return;
    const record=saved.get(node),old=record?.[attr];
    const source=old && old.rendered===raw?old.source:raw;
    const rendered=source==='Right' && node.parentElement?.previousElementSibling?.name==='calc-m'?
      ({en:'Right',es:'Derecha',zh:'右端点'})[lang]:translate(source);
    if(rendered!==raw){
      // An option without an explicit value would otherwise change the
      // form's value when its label changes.
      const p=node.parentElement;
      if(!attr && p?.tagName==='OPTION' && !p.hasAttribute('value'))p.value=p.value;
      if(attr)node.setAttribute(attr,rendered);
      else node.data=rendered;
    }
    if(rendered!==source || old){
      const fields=record||{};
      fields[attr]={source,rendered};saved.set(node,fields);
    }
  }
  function walk(node){
    if(node.nodeType===3){paint(node,'');return;}
    if(node.nodeType!==1)return;
    if(node.matches('script,style,math,canvas,template,code,pre,kbd,samp,[translate="no"],[data-no-translate],[contenteditable]:not([contenteditable="false"]),mjx-container,.katex,.kv-lang,.ks-note,.ks-custom p,[data-q],.kv-recent,.ks-measurements'))return;
    if(node.matches('svg')){
      if(node.hasAttribute('aria-label'))paint(node,'aria-label');
      if(node.closest('#at-traces'))node.querySelectorAll('text').forEach(walk);
      return;
    }
    for(const attr of attrs)if(node.hasAttribute(attr))paint(node,attr);
    if(node.matches('input,textarea'))return;
    for(let child=node.firstChild;child;child=child.nextSibling)walk(child);
  }
  function refresh(){
    walk(document.body);
    const title=document.querySelector('title');
    if(title)walk(title);
  }
  const observer=new MutationObserver(batch=>{
    for(const r of batch){
      const host=r.target.nodeType===3?r.target.parentElement:r.target;
      if(!host?.isConnected || host.closest('script,style,svg,math,canvas,.katex,mjx-container,pre,code,[data-no-translate],[translate="no"]'))continue;
      if(r.type==='attributes'){
        if(!host.closest('[contenteditable="true"],.ks-note,[data-q]'))paint(host,r.attributeName);
      }else if(!host.closest(skip)){
        if(r.type==='characterData')paint(r.target,'');
        else for(const node of r.addedNodes)if(node.isConnected)walk(node);
      }
    }
  });
  function send(frame){
    try{
      const origin=new URL(frame.src,location.href).origin;
      if(own(origin))frame.contentWindow?.postMessage({type:'kv:language',lang},origin);
    }catch{}
  }
  let select,display;
  function set(code,persist=false){
    if(!valid(code))return;
    if(persist)remember(code);
    const previous=lang;
    lang=code;
    root.lang=tags[code];
    if(select){
      select.value=code;
      select.setAttribute('aria-label',labels[code]);
      select.title=labels[code]+' · '+names[code];
      display.textContent=code==='zh'?'中':code.toUpperCase();
    }
    observer.disconnect();
    if(lang!=='en'||previous!=='en')refresh();
    if(lang!=='en')observer.observe(root,{childList:true,characterData:true,subtree:true,attributeFilter:attrs});
    document.querySelectorAll('iframe[src]').forEach(send);
    if(previous!==lang)window.dispatchEvent(new CustomEvent('kv:languagechange',{detail:{lang}}));
  }
  function mount(){
    if(embedded||root.matches('.kv-embed,.ks-embedded,.gp-embed')||new URLSearchParams(location.search).has('embed'))return;
    const container=document.createElement('span');
    container.className='kv-lang';container.setAttribute('translate','no');
    const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');
    icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');
    const path=document.createElementNS(icon.namespaceURI,'path');
    path.setAttribute('d','M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2C6 7 6 17 12 22M12 2c6 5 6 15 0 20');
    icon.append(path);
    display=document.createElement('span');display.setAttribute('aria-hidden','true');
    select=document.createElement('select');select.id='kv-language';
    for(const [code,name] of Object.entries(names)){
      const option=new Option(name,code);option.lang=tags[code];select.add(option);
    }
    select.addEventListener('change',()=>set(select.value,true));
    container.append(icon,display,select);
    const tools=document.querySelector('.kv-header--platform .kv-tools');
    const strip=document.querySelector('.kv-strip-in');
    const back=document.querySelector('.aw-return');
    if(tools)tools.prepend(container);
    else if(strip)strip.append(container);
    else if(back)back.after(container);
    else{
      const tray=document.createElement('div');tray.className='kv-lang-tray';
      tray.append(container);document.body.prepend(tray);
    }
  }
  window.KvI18n=Object.freeze({get lang(){return lang;},set,aliases,t:translate});
  window.addEventListener('message',event=>{
    if(!own(event.origin))return;
    if(embedded && event.source===parent && event.data?.type==='kv:language'){
      if(event.data.lang!==lang)set(event.data.lang);
    }else if(event.data?.type==='kv:language-ready'){
      for(const f of document.querySelectorAll('iframe[src]'))if(f.contentWindow===event.source)send(f);
    }
  });
  if(embedded){
    try{
      const host=new URL(document.referrer).origin;
      if(own(host))parent.postMessage({type:'kv:language-ready'},host);
    }catch{}
  }
  // Also covers subdomains whose referrer policy omits the parent URL.
  document.addEventListener('load',e=>{if(e.target.tagName==='IFRAME')send(e.target);},true);
  window.addEventListener('pageshow',e=>{if(e.persisted && !embedded)set(read());});
  window.addEventListener('storage',e=>{if(e.key===key && valid(e.newValue) && !embedded)set(e.newValue);});
  // Let the existing controls capture their English defaults first. This also
  // prevents a narrow search placeholder becoming the original on a resize.
  function init(){mount();set(lang);}
  if(document.readyState==='complete')init();
  else document.addEventListener('DOMContentLoaded',init,{once:true});
})();
