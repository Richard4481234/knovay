/* UI language is a display preference. Never replace the component that owns
   an input, parse translated HTML, reload a lab, or store page content. */
(function () {
  'use strict';
  if (window.KvI18n || !window.KvMessages) return;
  const root=document.documentElement, catalog=window.KvMessages;
  const locales={
    en:{name:'English',label:'Language'},
    es:{name:'Español',label:'Idioma'},
    zh:{name:'简体中文',label:'语言',tag:'zh-Hans',short:'中'},
    fr:{name:'Français',label:'Langue'},
    pt:{name:'Português (Brasil)',label:'Idioma',tag:'pt-BR'},
    de:{name:'Deutsch',label:'Sprache'},
    ja:{name:'日本語',label:'言語',short:'日'}
  };
  const codes=Object.keys(locales);
  const valid=x=>typeof x==='string' && Object.hasOwn(locales,x);
  const tag=code=>locales[code].tag||code;
  const compact=code=>code==='zh'||code==='ja';
  const key='kv_lang', embedded=window.self!==window.top;
  const trusted=/^https:\/\/(?:(?:www|calculo|geoproof|physica|uil)\.)?knovay\.com$/;
  const own=origin=>trusted.test(origin) || (origin!=='null' && origin===location.origin);
  const tidy=s=>s.trim().replace(/\s+/g,' ');
  const byKey=new Map(Object.entries(catalog));
  const folded=new Map([...byKey].map(([k,v])=>[k.toLowerCase(),v]));
  const lookup=k=>byKey.get(k) || folded.get(k.toLowerCase());
  // Chinese and Japanese search terms often appear without spaces.
  const synonyms=new Map([
    ['Pythagorean Theorem',['ピタゴラスの定理','ピタゴラス','Pythagore','Pitágoras','Pythagoras']],
    ['Projectile Motion',['lançamento de projéteis','mouvement parabolique','Wurfparabel','斜方投射','投射運動']]
  ]);
  function aliases(...keys){
    return keys.flatMap(k=>{
      const row=k && lookup(k);
      if(!row)return [];
      const words=[row[1],row[5]].flatMap(t=>t?.match(/[\u3040-\u30ff\u3400-\u9fff]+/g)||[]);
      return row.concat(synonyms.get(k)||[],words.flatMap(s=>Array.from({length:Math.max(0,s.length-2)},(_,i)=>s.slice(i+1))));
    }).join(' ');
  }
  function read(){
    try {
      const x=document.cookie.match(/(?:^|;\s*)kv_lang=([^;]+)(?:;|$)/);
      if(valid(x?.[1]))return x[1];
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
  // Formatted messages follow the same language order as messages.js.
  const units={
    labs:['laboratorios','个实验','labos','laboratórios','Labore','件の実験'],
    games:['juegos','个游戏','jeux','jogos','Spiele','種類のゲーム'],
    categories:['categorías','个类别','catégories','categorias','Kategorien','カテゴリー'],
    explorers:['exploradores','个探究工具','outils','exploradores','Lernmodule','件の探究教材'],
    experiments:['experimentos','个实验','expériences','experimentos','Experimente','件の実験'],
    resources:['recursos','项资源','ressources','recursos','Materialien','件の教材'],
    'guided activities':['actividades guiadas','个引导活动','activités guidées','atividades guiadas','angeleitete Übungen','件のガイド付き課題'],
    'contest categories':['categorías de concurso','个竞赛类别','catégories de concours','categorias de competição','Wettbewerbskategorien','種類の競技'],
    simulations:['simulaciones','个模拟','simulations','simulações','Simulationen','件のシミュレーション'],
    lessons:['lecciones','节课','leçons','aulas','Lektionen','件のレッスン'],
    topics:['temas','个主题','thèmes','temas','Themen','件のトピック'],
    activities:['actividades','个活动','activités','atividades','Aktivitäten','件の課題'],
    questions:['preguntas','道题','questions','questões','Fragen','問'],
    problems:['problemas','道题','problèmes','problemas','Aufgaben','問'],
    sentences:['oraciones','个句子','phrases','frases','Sätze','文'],
    puzzles:['acertijos','道谜题','énigmes','desafios','Rätsel','問のパズル']
  };
  const fill=(values,...tokens)=>values[codes.indexOf(lang)-1].replace(/\{(\d+)\}/g,(_,n)=>tokens[n]);
  const number=s=>Number(s.replaceAll(',','')).toLocaleString(tag(lang),{maximumFractionDigits:10});
  function phrase(s,depth=0){
    if(!s || lang==='en' || depth>4)return s;
    const index=codes.indexOf(lang)-1;
    const direct=lookup(s);
    if(direct?.[index])return direct[index];
    let m=s.match(/^(\d+) ([a-z ]+)$/);
    if(m && Object.hasOwn(units,m[2]))return number(m[1])+(compact(lang)?'':' ')+units[m[2]][index];
    m=s.match(/^([\d,]+) (questions|problems|sentences|puzzles) from (\d+) tests,$/);
    if(m)return fill(['{0} {1} de {2} exámenes,','共 {0} {1}，来自 {2} 套试卷，','{0} {1} de {2} épreuves,','{0} {1} de {2} provas,','{0} {1} aus {2} Tests,','{2}回の試験から{0}{1}、'],number(m[1]),units[m[2]][index],m[3]);
    m=s.match(/^, plus ([\d,]+) for$/);
    if(m)return fill([', más {0} del período','，另有 {0} 道题供',', plus {0} pour',', mais {0} para',', dazu {0} für','、追加{0}問の'],number(m[1]));
    m=s.match(/^Stage (\d+) of (\d+): (.+)$/);
    if(m)return fill(['Etapa {0} de {1}','第 {0} 步，共 {1} 步','Étape {0} sur {1}','Etapa {0} de {1}','Schritt {0} von {1}','ステップ {0}/{1}'],m[1],m[2])+' · '+phrase(m[3],1);
    m=s.match(/^See all (\d+) results with filters$/);
    if(m)return fill(['Filtrar los {0} resultados','筛选全部 {0} 条结果','Filtrer les {0} résultats','Filtrar os {0} resultados','Alle {0} Treffer filtern','全{0}件を絞り込む'],m[1]);
    m=s.match(/^(\d+) results? for “(.*)”\.$/);
    if(m)return fill(m[1]==='1'?
      ['1 resultado para “{1}”.','“{1}”的搜索结果共 1 条','1 résultat pour « {1} ».','1 resultado para “{1}”.','1 Ergebnis für „{1}“.','「{1}」の検索結果は1件です。']:
      ['{0} resultados para “{1}”.','“{1}”的搜索结果共 {0} 条','{0} résultats pour « {1} ».','{0} resultados para “{1}”.','{0} Ergebnisse für „{1}“.','「{1}」の検索結果は{0}件です。'],m[1],m[2]);
    m=s.match(/^(Yes!|Try both shots\.) Both travel ([\d.]+) m\. The steeper shot stays in the air longer\.$/);
    if(m)return (m[1]==='Yes!'?['¡Sí! ','答对了！','Bravo ! ','Isso! ','Richtig! ','正解！']:
      ['Prueba ambos. ','两种发射都试试。','Essaie les deux tirs. ','Teste os dois lançamentos. ','Probiere beide Würfe aus. ','両方試そう。'])[index]+
      fill(['Los dos recorren {0} m. El de mayor ángulo pasa más tiempo en el aire.','两者的射程都是 {0} 米。发射角大的那个在空中停留更久。','Les deux tirs vont à {0} m. Le tir le plus incliné reste plus longtemps en l’air.','Ambos percorrem {0} m. A bola lançada com o ângulo maior fica mais tempo no ar.','Beide fliegen {0} m weit. Beim steileren Wurf bleibt der Ball länger in der Luft.','どちらも飛距離は{0} mです。角度が大きい方が長く空中にとどまります。'],number(m[2]));
    m=s.match(/^(.+), (introductory|intermediate|advanced), about (\d+) minutes$/);
    if(m)return phrase(m[1])+' · '+phrase(m[2])+' · '+fill(['unos {0} minutos','约 {0} 分钟','environ {0} min','cerca de {0} min','etwa {0} Min.','約{0}分'],m[3]);
    m=s.match(/^([0-9]+) min$/);
    if(m)return fill(['{0} min','{0} 分钟','{0} min','{0} min','{0} Min.','{0}分'],m[1]);
    m=s.match(/^(.+) field page$/);
    if(m)return fill(['Área de {0}','{0}专题','Matière · {0}','Área de {0}','Fachbereich {0}','{0}のページ'],phrase(m[1],depth+1));
    m=s.match(/^⏱ Speed (.*)$/);
    if(m)return '⏱ '+['Velocidad','速度','Vitesse','Velocidade','Tempo','速さ'][index]+' '+m[1];
    if(/^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday), [A-Za-z]+ \d+$/.test(s)){
      const options={weekday:'long',month:'long',day:'numeric'};
      const date=new Date();
      if(s===date.toLocaleDateString('en-US',options))return date.toLocaleDateString(tag(lang),options);
    }
    m=s.match(/^(\d+ explorers) and (\d+ guided activities)$/);
    if(m)return phrase(m[1])+[' y ','和',' et ',' e ',' und ','と'][index]+phrase(m[2]);
    m=s.match(/^(?:Showing )(\d+) resources?\.$/);
    if(m)return fill(['Se muestran {0} recursos.','显示 {0} 项资源。','Ressources affichées · {0}','Recursos exibidos · {0}','Materialien · {0}','教材{0}件を表示中。'],m[1]);
    m=s.match(/^(.+?) \((\d+)\)$/);
    if(m)return phrase(m[1],depth+1)+' ('+m[2]+')';
    for(const sep of [' | ',' · ',' — ',' • ',' / ']){
      if(s.includes(sep))return s.split(sep).map(x=>phrase(x,depth+1)).join(sep);
    }
    m=s.match(/^(Examples from|Related to|Center map on|Study|Start here|Open|Back to|Explore|Knovay GeoProof —) (.+)$/);
    if(m)return phrase(m[1],depth+1)+(compact(lang)?'':' ')+phrase(m[2],depth+1);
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
      ({en:'Right',es:'Derecha',zh:'右端点',fr:'Droite',pt:'Direita',de:'Rechts',ja:'右端'})[lang]:translate(source);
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
    root.lang=tag(code);
    if(select){
      select.value=code;
      const {name,label,short}=locales[code];
      select.setAttribute('aria-label',label);
      select.title=label+' · '+name;
      display.textContent=short||code.toUpperCase();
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
    for(const code of codes){
      const option=new Option(locales[code].name,code);option.lang=tag(code);select.add(option);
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
