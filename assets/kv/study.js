import { $, data, find, esc, launchId, launch, link, validMode, share, download, answer, clean } from './study-shared.js';

const app = $('ks-app');
const prefix = 'knovay.study.v1:';
const key = i => prefix+i.id;
// The same small subject illustration follows an experiment into the notebook.
const badge = i => `<span class="at-label" aria-hidden="true" data-subject="${esc(i.id.split('/')[0])}"><span class="at-spot"></span></span>`;
const itemLink = (id, state={}) => `<a href="${esc(link(id,state))}">${esc(find(id).title)}</a>`;
let warning = '';
const storageWarning = 'Storage is unavailable. Download a copy before leaving this page.';
function read(i) {
  try {
    const r = JSON.parse(localStorage.getItem(key(i)) || 'null');
    if (!r || r.v !== 1) return {};
    const choice = x => [0,1,2].includes(x) ? x : null;
    return {v:1,seen:Number(r.seen)||0,visits:Math.max(0,Number(r.visits)||0),saved:r.saved===true,
      note:typeof r.note === 'string' ? r.note.slice(0,4000) : '',done:r.done===true,
      pre:choice(r.pre),exit:choice(r.exit),preRight:r.preRight===true,exitRight:r.exitRight===true,
      measurements:[0,1].map(j=>clean(r.measurements?.[j],64)),unit:clean(r.unit,40),
      mode:validMode(r.mode),compare:r.compare===true,task:clean(r.task),left:launch(r.left),right:launch(r.right)};
  } catch { warning = storageWarning; return {}; }
}
const summary = r => [r.saved?'Saved':'',r.done?'Completed':'',r.pre!=null?'Prediction '+(r.preRight?'correct':'incorrect'):'',r.exit!=null?'Exit '+(r.exitRight?'correct':'incorrect'):''].filter(Boolean).join(' · ');
function notebook() {
  const savedPairs=data.flatMap(i=>{
    try {
      const record=JSON.parse(localStorage.getItem('knovay.pair.v1:'+i.id));
      return i.check&&record?.seen&&Array.isArray(record.runs)?[{i,record}]:[];
    } catch { return []; }
  }).sort((a,b)=>b.record.seen-a.record.seen);
  const records = data.map(i=>[i,read(i)]).filter(([,r])=>r.seen).sort((a,b)=>b[1].seen-a[1].seen);
  const paired = records.filter(([,r])=>r.pre!=null && r.exit!=null);
  const last = records[0];
  const favorites = records.filter(([,r])=>r.visits>1).sort((a,b)=>b[1].visits-a[1].visits).slice(0,3);
  const day = new Date();
  const today = data[Math.floor(Date.UTC(day.getFullYear(),day.getMonth(),day.getDate())/86400000)%data.length];
  const diagram = i => `<img src="${esc(i.thumbnail)}" width="160" height="80" loading="lazy" alt="">`;
  const starters = () => [launchId,'geoproof/pythagorean-theorem','calculo/area-riemann'].map(find).filter(Boolean).map(i=>
    `<a class="ks-unit" href="${esc(link(i.id,{mode:'learn'}))}" data-ks-theme="${esc(i.theme)}">${diagram(i)}<span><small>${esc(i.subject)}</small><b>${esc(i.question||i.title)}</b></span></a>`).join('');
  const row = ([i,r]) => `<article class="ks-unit at-record" data-ks-theme="${esc(i.theme)}">${diagram(i)}<div><small>${esc(i.subject)} · ${r.visits} ${r.visits===1?'visit':'visits'} · ${esc(new Date(r.seen).toLocaleDateString(undefined,{month:'short',day:'numeric'}))}</small>
    <h3>${itemLink(i.id,r)}</h3><small>${summary(r)}</small>
    ${r.measurements.some(Boolean)?'<p>'+esc(r.measurements.join(' → ')+' '+r.unit)+'</p>':''}
    ${r.note?'<p class="ks-note">'+esc(r.note)+'</p>':''}
    <button type="button" class="ks-text" data-erase="${i.id}">Remove entry</button></div></article>`;
  const group = (name,items) => items.length ? `<section class="ks-section"><h2>${name}</h2><div class="ks-grid">${items.map(row).join('')}</div></section>` : '';
  app.innerHTML = `<nav class="ks-ways" aria-label="Keep learning"><a href="/learn/">Full lessons &amp; progress</a><a href="/collections/">Collections</a><a href="/courses/">Courses</a><a href="/games/#/daily">Daily puzzles</a></nav>
    <p role="status">${warning}</p>
    <section class="ks-section"><h2>Classroom experiments</h2>
      <p><a href="/classroom/">Open the 20 classroom labs</a>. Each saves a separate pair of settings. Reopen a lab to download or clear its entry.</p>
      <div class="ks-grid">${savedPairs.map(({i,record})=>`<a class="ks-unit" href="/classroom/?lab=${i.id}&amp;resume=1"><span><b>${esc(i.title)}</b><small>${Array.isArray(record.log)?record.log.length:0} recorded pairs</small></span></a>`).join('')}</div></section>
    <p>Today's investigation · ${itemLink(today.id,{mode:'challenge'})}</p>
    ${favorites.length ? '<p>Most visited on this device · '+favorites.map(([i,r])=>itemLink(i.id,r)).join(' · ')+'</p>' : ''}
    ${!last ? `<section class="ks-last at-start"><h2>Your first investigation</h2><p>Choose a lab and write an observation in Notes. You can pick up here where you left off.</p>
      <div class="ks-grid">${starters()}</div><a href="/learn/#shorts">All five-minute investigations →</a></section>` :
    `<section class="ks-panel ks-last"><div class="at-title">${badge(last[0])}<div><p class="ks-tag">Continue</p><h2>${itemLink(last[0].id,last[1])}</h2></div></div>
      <p>${records.length} explored · ${records.filter(([,r])=>r.done).length} marked complete · ${records.filter(([,r])=>r.saved).length} saved</p>
      ${paired.length?`<p>Across ${paired.length} paired checks, ${paired.filter(([,r])=>r.preRight).length} first predictions and ${paired.filter(([,r])=>r.exitRight).length} exit answers were correct. These are first attempts on different questions.</p>`:''}
      <p>Try next · ${last[0].next.map(id=>itemLink(id)).join(' · ')}</p>
      <div class="ks-row"><button id="export">Download notes</button><button id="erase">Erase study entries</button></div></section>
      ${group('Saved experiments',records.filter(([,r])=>r.saved))}
      ${group('Recently explored',records.filter(([,r])=>!r.saved))}
      <p>Classroom experiments and the original ideal projectile study restore numerical settings. For other original labs, write individual settings in your notes. Erasing study entries leaves classroom experiments and full lesson progress intact.</p>`}`;
  app.querySelector('[role="status"]').after(app.querySelector('.ks-last'));
  function remove(ids) {
    if (!confirm('Remove the selected study entries, including notes and responses, from this browser?')) return;
    try { ids.forEach(id=>localStorage.removeItem(prefix+id)); } catch { warning = storageWarning; }
    notebook();
  }
  if (!last) return;
  $('export').onclick = ()=>download('Knovay-notebook.txt',records.map(([i,r])=>[i.title,summary(r),
    new URL(link(i.id,r),location.origin).href,'A / B: '+r.measurements.join(' / ')+' '+r.unit,r.note].join('\n')).join('\n\n'));
  $('erase').onclick=()=>remove(records.map(([i])=>i.id));
  for (const b of app.querySelectorAll('[data-erase]')) b.onclick=()=>remove([b.dataset.erase]);
}

function study() {
  // A local resume never takes precedence over a shared experiment or a task.
  if (location.search==='?resume=1' && !location.hash) {
    const last = data.map(i=>[i,read(i)]).filter(([,r])=>r.seen).sort((a,b)=>b[1].seen-a[1].seen)[0];
    history.replaceState(null,'',last ? link(last[0].id,last[1]) : link(launchId,{mode:'explore',compare:true}));
  }
  const query = new URLSearchParams(location.search);
  const i = find(query.get('lab'));
  if (!i) {
    app.innerHTML='<div class="ks-section"><h1>Choose an experiment</h1><p>Choose a starting point below or <a href="/explore/">search all subjects</a>.</p><div class="ks-grid">'+data.filter(x=>x.activity).map(x=>`<a class="ks-unit" href="${esc(link(x.id))}">${esc(x.title)}</a>`).join('')+'</div></div>';
    return;
  }
  const h = new URLSearchParams(location.hash.slice(1,4500));
  const task = clean(h.get('task')).trim();
  const projectile = i.id===launchId, a=i.activity;
  const mode = validMode(query.get('mode'));
  const compare = query.get('compare')==='1';
  // A fresh guided visit starts on the first angle named in the activity.
  // A linked launch keeps its own parameters, including after opening Compare.
  const startPair = compare || (mode==='learn' && !h.has('left'));
  const initial = {left:launch(h.get('left'))||(startPair?'20,30,0,9.81,ball':'20,45,0,9.81,ball'), right:launch(h.get('right'))||'20,60,0,9.81,ball'};
  let r = read(i);
  // A fresh link starts the requested setup. Keep an existing saved setup until explicitly replaced.
  const state = {mode,compare,task,...(projectile?initial:{})};
  r = { ...r,v:1,seen:Date.now(),visits:(r.visits||0)+1,measurements:r.measurements||['',''],unit:r.unit||'' };
  const badSetup = projectile && ['left','right'].some(k=>h.has(k)&&!launch(h.get(k)));
  const experiment = new URL(i.url);
  const flights = new Map();
  let sharedPlot;
  function flightTable() {
    if(!projectile) return;
    if (sharedPlot) sharedPlot(state,flights);
    const rows=['left','right'].filter(k=>(k==='left'||state.compare)&&flights.has(k));
    $('flights').innerHTML = rows.length ? '<table><caption>Launch predictions · The full labs below use independent scales</caption><thead><tr><th>Run</th><th>Range</th><th>Peak</th><th>Time</th></tr></thead><tbody>'+
      rows.map(k=>{
        const [range,height,t]=flights.get(k);
        return `<tr><th>${k==='left'?'A':'B'} · ${state[k].split(',')[1]}°</th><td>${range.toFixed(1)} m</td><td>${height.toFixed(1)} m</td><td>${t.toFixed(2)} s</td></tr>`;
      }).join('')+'</tbody></table>':'';
  }
  document.title=i.title+' · Study | Knovay';
  app.dataset.ksTheme=i.theme;
  const check = (idx,kind,label) => !a ? '' : `<fieldset class="ks-check" id="${kind}"><legend>${label}</legend>
    <p>${esc(a[idx][0])}</p>${a[idx].slice(1,4).map((v,j)=>`<label><input type="radio" name="${kind}" value="${j}"> ${esc(v)}</label>`).join('')}
    <button type="button" class="ks-solid" id="${kind}-submit">${kind==='pre'?'Record prediction':'Check answer'}</button>
    <p role="status" id="${kind}-result"></p></fieldset>`;
  const steps = a?.[1] || ['Choose one feature to vary. Record your starting setup and predict which result will change.','Change that feature, keeping the others fixed. Compare the two results. Can you explain what stayed the same?'];
  app.innerHTML = `<div class="ks-head">
    <div class="at-title">${badge(i)}<div><p class="ks-tag">${esc(i.subject)} / ${esc(i.level)}</p><h1>${esc(i.title)}</h1></div></div>
    <nav class="ks-modes" aria-label="Study mode">${['explore','learn','challenge'].map(m=>`<button type="button" data-mode="${m}">${m[0].toUpperCase()+m.slice(1)}</button>`).join('')}</nav>
  </div>
  ${task?'<div class="ks-custom"><strong>Question from a shared link</strong><p>'+esc(task)+'</p></div>':''}
  <div class="ks-actions ks-row">
    ${a?'<a class="ks-class-link" href="/classroom/?lab='+i.id+(task?'#'+new URLSearchParams({task}):'')+'">Classroom experiment ↗</a>':''}
    <button id="compare">Compare</button><button id="reload" title="Reload the initial setup">Reset</button><button id="present">Present</button>
    <button id="full">Fullscreen</button><button id="save">Save</button><button id="share">Share</button>
    <button class="ks-jump" data-scroll="notes">Notes</button><a href="/notebook/">My notebook</a><a href="${esc(i.url)}" id="original">Original lab ↗</a>
    <details><summary>More</summary><div class="ks-row"><button class="ks-jump" data-scroll="guide">Instructions</button><a href="/teachers/?lab=${i.id}">Create activity</a><button id="report">Report an issue</button></div></details>
  </div>
  <p id="ks-warning" role="alert">${badSetup?'Invalid launch settings were replaced with defaults.':''}</p>
  <div id="ks-feedback" role="status"></div><input id="ks-link" aria-label="Link to share" readonly hidden>
  <div class="ks-work">
    <aside class="ks-panel" id="guide" tabindex="-1">
      <button class="ks-jump ks-mobile-run" data-scroll="frames">Jump to experiment ↓</button>
      <section data-screen="learn"><p class="ks-tag">${a?'5 minutes':'Guided exploration'}</p>
        <h2>${esc(a?.[0]||'Investigate')}</h2><p>${esc(i.prompt)}</p>
        ${check(3,'pre','01 · Predict')}
        <h3>${a?'02 · ':''}Try it</h3>
        <ol>${steps.map(s=>'<li>'+esc(s)+'</li>').join('')}</ol>
        <details class="ks-reason"><summary>${a?'See the reasoning':'What to look for'}</summary><p>${esc(a?.[2]||i.description)}</p></details>
        ${check(4,'exit','03 · Exit question')}
        <button id="next">Try a challenge →</button>
      </section>
      <section data-screen="challenge"><p class="ks-tag">Challenge</p><h2${task?' translate="no"':''}>${esc(task||i.prompt)}</h2>
        <p id="variation">${esc(a?.[5]||'Use two examples. Which parts of your conclusion follow from the model, and which would need a proof?')}</p>
        <button id="what-if">What if…</button>
        <p>Write down your prediction and test it in the lab. Record evidence in <button class="ks-jump" data-scroll="notes">Notes</button>.</p>
        <a href="/teachers/?lab=${i.id}">Create your own challenge →</a>
      </section>
      <button id="complete">Mark complete</button>
    </aside>
    <div class="ks-stage"><div id="flights"></div><div id="frames" tabindex="-1"></div><p class="ks-muted">${projectile?'Save or share to reopen the current launch settings.':'Save or share opens this lab and mode. Record individual settings below.'} Use the controls inside each lab for playback.</p></div>
  </div>
  <div class="ks-bottom">
    <section class="ks-panel" id="notes" tabindex="-1"><p class="ks-tag">Notebook · This browser only</p><h2>What did you notice?</h2>
      <label for="note">Prediction, setup and observations</label><textarea id="note" rows="4" maxlength="4000" placeholder="I changed… I expected… I observed…"></textarea>
      <div class="ks-numbers"><label>Run A<input id="run-a" maxlength="64" inputmode="decimal"></label><label>Run B<input id="run-b" maxlength="64" inputmode="decimal"></label><label>Quantity / unit<input id="unit" maxlength="40" placeholder="Range (m)"></label></div>
      <div id="bars"></div>
      <div class="ks-row"><button id="download">Download entry</button><span id="saved-status" role="status"></span></div>
    </section>
    <section class="ks-panel"><p class="ks-tag">Connections</p><h2>Where else does this idea appear?</h2>
      <p>${esc(i.connection||'Explore another question in '+i.subject.toLowerCase()+'.')}</p>
      <ul>${i.next.map(id=>'<li>'+itemLink(id)+'</li>').join('')}</ul>
      ${i.lessons.length?'<h3>Related lessons</h3>'+i.lessons.map(([slug,name,minutes])=>`<p><a href="/learn/${slug}/">${esc(name)} · ${minutes} min</a></p>`).join(''):''}
      <a href="/collections/">Browse collections →</a>
    </section>
  </div>`;
  const feedback = msg => { $('ks-feedback').textContent=msg; };
  function persist() {
    if (!r.saved) Object.assign(r,state);
    try { localStorage.setItem(key(i),JSON.stringify(r)); return true; }
    catch { $('ks-warning').textContent=storageWarning; return false; }
  }
  function updateURL() {
    const path=link(i.id,state);
    if (location.pathname+location.search+location.hash !== path) history.replaceState(null,'',path);
    $('ks-link').hidden=true;
    $('original').href=i.url+(projectile?'#launch='+state.left:'');
    flightTable();
    $('save').textContent=r.saved?'Update saved lab':'Save';
    $('complete').textContent=r.done?'Completed ✓':'Mark complete';
    $('complete').setAttribute('aria-pressed',!!r.done);
    $('compare').setAttribute('aria-pressed',state.compare);
    $('compare').textContent=state.compare?'Close comparison':'Compare';
    $('frames').classList.toggle('ks-pair',state.compare);
    $('guide').hidden=state.mode==='explore';
    app.querySelectorAll('[data-screen]').forEach(el=>el.hidden=el.dataset.screen!==state.mode);
    app.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===state.mode));
    if (persist()) $('saved-status').textContent='Saved on this device';
  }
  function mount(side) {
    const panel = document.createElement('section');
    panel.id = 'ks-'+side;
    const label = (side==='left'?'A':'B')+' · '+i.title;
    const caption = document.createElement('div');
    caption.className = 'ks-caption'; caption.textContent=label;
    const frame = document.createElement('iframe');
    frame.title=label; frame.referrerPolicy='no-referrer';
    const src=new URL(experiment);
    src.searchParams.set('embed','1');
    src.searchParams.set('study','1');
    if (projectile) src.hash='launch='+state[side];
    frame.src=src.href;
    panel.append(caption,frame);
    if ($('ks-'+side)) $('ks-'+side).replaceWith(panel);
    else $('frames').append(panel);
  }
  if (projectile && window.KvAtlasPair) {
    const panel=document.createElement('section');
    panel.className='at-pair';
    panel.setAttribute('aria-label','Compare trajectories on common axes');
    $('flights').before(panel);
    sharedPlot=window.KvAtlasPair.setup(panel,(side,column,value)=>{
      const fields=state[side].split(',');
      fields[column]=value;
      const settings=launch(fields.join(','));
      if (!settings || settings===state[side]) return;
      flights.delete(side);
      state[side]=settings;
      mount(side);
      updateURL();
    });
  }
  if (projectile) window.addEventListener('message',event=>{
    if (event.origin!==experiment.origin || event.data?.type!=='knovay-launch') return;
    const side=['left','right'].find(k=>$('ks-'+k)?.querySelector('iframe').contentWindow===event.source);
    const v=launch(event.data.values);
    if (!side || !v) return;
    const stats = event.data.stats;
    if (!Array.isArray(stats) || stats.length!==3 || !stats.every(Number.isFinite)) return;
    flights.set(side,stats);
    if (state[side]===v) { flightTable(); return; }
    state[side]=v; updateURL(); feedback('');
  });
  mount('left');
  if (state.compare) mount('right');
  $('compare').onclick=()=>{
    state.compare=!state.compare;
    if (state.compare) mount('right'); else { $('ks-right').remove(); flights.delete('right'); }
    updateURL();
  };
  $('reload').onclick=()=>{
    if(projectile) Object.assign(state,initial);
    flights.clear(); $('frames').replaceChildren(); mount('left');
    if(state.compare) mount('right');
    updateURL(); feedback('Initial setup reloaded. Your notes are unchanged.');
  };
  const show = mode => { state.mode=mode; updateURL(); };
  app.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>show(b.dataset.mode));
  $('next').onclick=()=>{show('challenge'); $('what-if').focus();};
  let variant=0;
  const variations=[
    'Reverse the change you made. Will the result return to its starting value? Explain any difference.',
    'Try a case near the edge of the allowed range. Which assumption matters most there?',
    'Which two different setups could give the same result? Try to find them, or explain why that is impossible.',
    a?.[5]||i.prompt
  ];
  $('what-if').onclick=()=>{ $('variation').textContent=variations[variant++%variations.length]; };
  function present(on) {
    document.body.classList.toggle('ks-present',on);
    $('present').setAttribute('aria-pressed',on); $('present').textContent=on?'End presentation':'Present';
  }
  for (const b of app.querySelectorAll('[data-scroll]')) b.onclick=()=>{
    const target=b.dataset.scroll;
    if(target==='guide') { present(false); show('learn'); }
    $(target).focus({preventScroll:true}); $(target).scrollIntoView({block:'start'});
  };
  $('present').onclick=()=>present(!document.body.classList.contains('ks-present'));
  document.addEventListener('keydown',e=>{ if(e.key==='Escape') present(false); });
  $('full').hidden=!document.fullscreenEnabled;
  $('full').onclick=async()=>{
    try { if(document.fullscreenElement) await document.exitFullscreen(); else await app.requestFullscreen(); }
    catch { feedback('Fullscreen is unavailable. Try Present instead.'); }
  };
  document.addEventListener('fullscreenchange',()=>{ $('full').textContent=document.fullscreenElement?'Exit fullscreen':'Fullscreen'; });
  $('report').onclick=async()=>{
    if(document.fullscreenElement) await document.exitFullscreen();
    present(false);
    document.querySelector('footer [data-kv-report]')?.click();
  };
  $('share').onclick=async()=>feedback(await share(link(i.id,state),$('ks-link'))+(projectile?' Launch settings included.':' Individual controls are not included.')+(task?' The shared question is included.':'')+' Notes and answers stay private.');
  $('save').onclick=()=>{
    Object.assign(r,state,{saved:true});
    updateURL();
    if(persist()) feedback(projectile?'Setup saved to My notebook.':'Lab and mode saved. Add settings to your notes below.');
  };
  $('complete').onclick=()=>{r.done=!r.done; updateURL();};
  if (a) for(const [kind,idx] of [['pre',3],['exit',4]]) {
    const result = $(kind+'-result');
    if (r[kind]!=null) result.textContent='First answer recorded. Try again for practice.';
    $(kind+'-submit').onclick=()=>{
      const selected=$(kind).querySelector('input:checked');
      if (!selected) {result.textContent='Select one answer first.';return;}
      const right=Number(selected.value)===a[idx][4];
      if(r[kind]==null){r[kind]=Number(selected.value);r[kind+'Right']=right;persist();}
      result.textContent=kind==='pre'?'Prediction recorded. Test it in the lab.':(right?'Correct. ':'Review the reasoning and try again. ')+(r.pre!=null?'Your first prediction was '+(r.preRight?'correct.':'different from the model.')+' The expected answer was “'+answer(a[3])+'”.':'');
    };
  }
  function plot() {
    const [x,y]=r.measurements.map(Number);
    const max=Math.max(Math.abs(x),Math.abs(y));
    $('bars').replaceChildren();
    if (!r.measurements.every(s=>s.trim()!=='') || !Number.isFinite(max) || max===0) return;
    for(const [j,n] of [x,y].entries()){
      const line=document.createElement('div');
      line.className='ks-bar';
      line.textContent=(j?'B · ':'A · ')+n+' '+r.unit;
      const mark=document.createElement('i');
      mark.style.width=(Math.abs(n)/max*50)+'%';
      mark.style.marginLeft=(n>=0?50:50+n/max*50)+'%';
      line.append(mark);$('bars').append(line);
    }
  }
  for(const [id,value] of [['note',r.note],['run-a',r.measurements[0]],['run-b',r.measurements[1]],['unit',r.unit]]){
    $(id).value=value||'';
    $(id).oninput=()=>{
      r.note=$('note').value;r.measurements=[$('run-a').value,$('run-b').value];r.unit=$('unit').value;
      plot(); $('saved-status').textContent=persist()?'Saved on this device':'Only in this tab';
    };
  }
  $('download').onclick=()=>download('Knovay-'+i.id.split('/')[1]+'.txt',[i.title,i.prompt,summary(r),new URL(link(i.id,state),location.origin).href,'A / B: '+r.measurements.join(' / ')+' '+r.unit,r.note].join('\n'));
  plot(); updateURL();
}
if ($('ks-app').parentElement.dataset.ks==='notebook') {
  notebook();
  window.addEventListener('pageshow',e=>{ if(e.persisted) notebook(); });
  window.addEventListener('storage',e=>{ if(!e.key || e.key.startsWith(prefix)||e.key.startsWith('knovay.pair.v1:')) notebook(); });
} else study();
