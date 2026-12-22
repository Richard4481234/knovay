import { $, data, find, esc, launchId, link } from './study-shared.js';
import { clean as cleanProgress } from './learn/progress.js';
import { cleanLab } from './learn/labstore.js';

// Read-only. Use the catalog as an allowlist and never copy private answers,
// measurements, or notes into markup, map URLs or recommendation text.
const app=$('kd-app'),lessons=JSON.parse($('kd-lessons').textContent);
const groups={geoproof:'Geometry',physica:'Physics',calculo:'Calculus', 'linear-algebra':'Linear algebra'};
const family=i=>i.id.split('/')[0];
const spot=i=>`<i aria-hidden="true" data-spot="${family(i)}"></i>`;
const figure=i=>`<img width="146" height="84" src="${esc(i.thumbnail)}" alt="">`;
const subjects=Object.keys(groups);
const courseKeys=[...new Set(lessons.map(l=>l[2]).filter(Boolean))];
const byDate=(a,b)=>b.when-a.when;
const validTime=x=>Number.isSafeInteger(x)&&x>0&&x<=8640000000000000?x:0;
const today=()=>{
  const d=new Date();
  return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000);
};
function historyOnDevice(){
  let warning='';
  function record(key){
    let value;
    try{value=localStorage.getItem(key)}catch{warning='Storage is unavailable. You can still explore every lab.';return null}
    try{return value?JSON.parse(value):null}catch{warning='Some progress could not be read. The original entries are unchanged.';return null}
  }
  const main=cleanProgress(record('kv-learn'));
  const courses=new Map(courseKeys.map(key=>[key,cleanProgress(record('kv-learn:lessons:'+key))]));
  const native=new Map([...new Set(data.map(i=>i.native).filter(Boolean))].map(key=>[key,cleanLab(record('kv-learn:lab:'+key),key)]));
  const guided=lessons.flatMap(([id,title,key])=>{
    const l=courses.get(key)?.lessons[id]||main?.lessons[id];
    if(!l)return [];
    return [{id,title,href:'/learn/'+id+'/',when:validTime(l.updated)||validTime(l.started),passed:l.mastery?.passed===true,attempted:l.mastery?.tries>0}];
  }).sort(byDate);
  const seen=new Map();
  const sessions=[];
  for(const i of data){
    const r=record('knovay.study.v1:'+i.id);
    const t=r?.v===1?validTime(r.seen):0;
    const s={i,when:t,saved:!!t&&r.saved===true,done:!!t&&r.done===true};
    if(t){
      s.href=link(i.id,{mode:r.mode,compare:r.compare===true,left:r.left,right:r.right,task:r.task});
      if(i.challenge&&[0,1,2].includes(r.exit))s.correct=r.exit===i.check;
      sessions.push({i,title:i.title,href:s.href,when:t,done:s.done,kind:'Study'});
    }
    if(i.path){
      const slug=i.path.split('/').filter(Boolean).pop();
      const lab=native.get(i.native)?.explorers[slug]||main?.labs[slug];
      const visit=Math.max(validTime(lab?.visited),...Object.values(lab?.done||{}).map(validTime));
      if(visit){
        s.when=Math.max(s.when,visit);
        s.investigations=Object.values(lab.done).filter(validTime).length;
        sessions.push({i,title:i.title,href:i.path,when:visit,kind:'Lab'});
      }
    }
    if(i.challenge){
      const pair=record('knovay.pair.v1:'+i.id);
      const time=Array.isArray(pair?.runs)?validTime(pair.seen):0;
      if(time){
        s.when=Math.max(s.when,time);
        sessions.push({i,title:i.title,when:time,href:'/classroom/?lab='+i.id+'&resume=1',kind:'Classroom'});
      }
    }
    if(s.when)seen.set(i.id,s);
  }
  for(const l of guided)if(l.when)sessions.push({...l,i:data.find(i=>i.lessons.some(([id])=>id===l.id)),kind:'Lesson',done:l.passed});
  sessions.sort(byDate);
  return {seen,guided,sessions,warning};
}
const connections={
  'geoproof/viviani':[['geoproof/area-inradius','Split the triangle into three smaller triangles. What does each perpendicular contribute to the area?'],['geoproof/triangle-area-sine','Write the altitude using a side and an angle.'],['geoproof/dilation','Scale every side. How does the sum of the distances change?']],
  'physica/projectile':[['physica/projectile-drag','Does the range tie survive air resistance?'],['calculo/derivative-tangent','At the top of the arc, what is the slope?'],['linear-algebra/vectors-span','Resolve a launch velocity into two components.']],
  'calculo/derivative-tangent':[['physica/projectile','Find the instant when vertical velocity is zero.'],['calculo/direction-fields','Use the slope at each point to trace a curve.']],
  'linear-algebra/matrix-transformations':[['geoproof/dilation','Compare a dilation with a diagonal matrix.'],['calculo/jacobian-transformations','Follow the area of a small square as the grid bends.']]
};
function neighbors(i) {
  const chosen=new Map();
  for(const [id,why] of connections[i.id]||[])if(find(id))chosen.set(id,why);
  for(const id of i.next)if(id!==i.id&&find(id)&&!chosen.has(id))chosen.set(id,'');
  return [...chosen].slice(0,3).map(([id,why])=>({i:find(id),why}));
}
let state,day,center;
const selected=()=>find(new URLSearchParams(location.search).get('lab'));
function startPoint(){
  return selected()||state.sessions.find(s=>s.i)?.i||find(launchId);
}
function label(i) {
  const s=state.seen.get(i.id);
  return s?.done?'Marked complete':s?.correct===false?'Review exit question':s?.correct?'Exit check correct':s?.saved?'Saved':s?'Visited':i.level;
}
function suggestions(focus) {
  const entries=new Map();
  function offer(i,reason,href){
    if(i&&entries.size<3&&!entries.has(i.id))entries.set(i.id,{i,reason,href:href||link(i.id)});
  }
  const wrong=[...state.seen.values()].filter(s=>s.correct===false).sort(byDate);
  if(wrong.length)offer(wrong[0].i,'Revisit your first exit answer',link(wrong[0].i.id,{mode:'challenge'}));
  const nearby=neighbors(focus);
  for(const {i} of nearby)if(!state.seen.has(i.id))offer(i,'Related to '+focus.title);
  for(const i of data.filter(i=>i.challenge&&!state.seen.has(i.id)&&i.id!==focus.id))offer(i,'Five-minute investigation');
  for(const {i} of nearby)offer(i,'Practice again');
  return [...entries.values()];
}
function drawMap(i,move=false){
  center=i;
  $('kd-select').value=i.id;
  const group=$('kd-map');
  group.innerHTML=`<article class="kd-origin">
    ${figure(i)}<small>${esc(i.subject)} · ${esc(label(i))}</small>
    <h3 id="kd-focal" tabindex="-1">${esc(i.title)}</h3>
    <p>${esc(i.connection||i.prompt)}</p>
    <a class="kd-go" href="${esc(state.seen.get(i.id)?.href||link(i.id))}">Open study <span aria-hidden="true">→</span></a>
    ${i.lessons[0]?`<a class="kd-lesson" href="/learn/${esc(i.lessons[0][0])}/">Guided lesson</a>`:''}
  </article>
  <svg class="kd-lines" viewBox="0 0 100 300" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M0 150C60 150 24 50 100 50M0 150H100M0 150C60 150 24 250 100 250"/></svg>
  <div class="kd-branches">${neighbors(i).map(({i:n,why})=>`<article>
    ${spot(n)}<div><small>${esc(n.subject)} · ${esc(label(n))}</small>
    <h3><a href="${esc(link(n.id))}">${esc(n.title)}</a></h3>${why?`<p>${esc(why)}</p>`:''}</div>
    <button type="button" data-center="${n.id}" aria-label="Center map on ${esc(n.title)}">Map <span aria-hidden="true">→</span></button>
  </article>`).join('')}</div>`;
  if(move)$('kd-focal').focus({preventScroll:false});
}
function navigate(i,move){
  if(!i||i===center)return;
  const u=new URL(location.href);
  u.searchParams.set('lab',i.id);u.hash='map';
  try{history.pushState(null,'',u)}catch{/* Some local file viewers restrict URL changes. */}
  drawMap(i,move);
}
function render(){
  day=today();state=historyOnDevice();
  const focus=startPoint(),all=[...state.seen.values()],recent=state.sessions[0];
  const first=recent||{i:focus,title:focus.title,href:link(focus.id)};
  const daily=data.filter(i=>i.challenge),challenge=daily[((day%daily.length)+daily.length)%daily.length];
  const checked=all.filter(s=>s.correct!==undefined);
  const lesson=state.guided.find(l=>!l.passed);
  const saved=all.filter(s=>s.saved).sort(byDate);
  const done=all.filter(s=>s.done).length;
  const active=first.i||focus;
  const stat=(n,title)=>`<div><dt>${title}</dt><dd>${n}</dd></div>`;
  const mapOptions=subjects.map(key=>`<optgroup label="${groups[key]}">${data.filter(i=>family(i)===key).sort((a,b)=>a.title.localeCompare(b.title,'en')).map(i=>`<option value="${i.id}">${esc(i.title)}</option>`).join('')}</optgroup>`).join('');
  app.innerHTML=`<header class="kd-title"><div><h1>My dashboard</h1><p>Progress in this browser · <a href="/notebook/">My notebook (${saved.length})</a></p></div>
    <dl>${stat(all.length,'Labs visited')}${stat(done,'Marked complete')}${stat(state.guided.filter(l=>l.passed).length,'Lessons passed')}</dl></header>
    ${state.warning?`<p role="status">${esc(state.warning)}</p>`:''}
    <div class="kd-lead">
      <section class="kd-start" data-id="${active.id}">
        <small>${recent?(first.done?'Revisit':'Continue')+' · '+esc(first.kind):'Start here · '+esc(active.subject)}</small>
        <h2>${esc(first.title)}</h2>
        <p>${recent?esc(first.i?.prompt||'Continue from the last stage you visited in this lesson.'):esc(active.prompt)}</p>
        <a class="kd-go" id="kd-resume" href="${esc(first.href)}">${recent?(first.done?'Review':'Resume'):'Start study'} <span aria-hidden="true">→</span></a>
        <a class="kd-more" href="#map">Learning map ↓</a>
      </section>
      <section class="kd-today">${spot(challenge)}<small>Daily challenge · 5 min</small>
        <h2>${esc(challenge.challenge)}</h2><p>${esc(challenge.title)}</p>
        <a id="kd-daily" href="${esc(link(challenge.id,{mode:'challenge'}))}">Try the challenge <span aria-hidden="true">→</span></a>
      </section>
    </div>
    <section id="map" aria-labelledby="kd-heading">
      <div class="kd-map-head"><div><h2 id="kd-heading">Learning map</h2><p>Open a title to study it, or choose Map to follow its connections.</p></div>
      <label>Center the map on<select id="kd-select">${mapOptions}</select></label></div>
      <div id="kd-map"></div>
    </section>
    <section aria-labelledby="kd-suggest"><h2 id="kd-suggest">${all.length?'Recommended for you':'Explore next'}</h2>
      <div class="kd-picks">${suggestions(focus).map(({i,reason,href})=>`<a href="${esc(href)}">${figure(i)}<small>${esc(reason)}</small><strong>${esc(i.title)} →</strong></a>`).join('')}</div>
    </section>
    <section class="kd-progress"><div><h2>Mastery checks</h2>
      <p>${checked.length?`${checked.filter(s=>s.correct).length} of ${checked.length} first exit answers correct.`:'Complete an exit question in Study to see your first result.'} Lesson passes come from graded mastery checks.</p>
      <ul>${subjects.map(key=>{
        const sub=checked.filter(s=>family(s.i)===key);
        return `<li><b>${groups[key]}</b><span>${sub.length?sub.filter(s=>s.correct).length+' of '+sub.length+' correct':'No exit checks yet'}</span></li>`;
      }).join('')}</ul>
      ${lesson?`<a href="${lesson.href}">Continue ${esc(lesson.title)} →</a>`:'<a href="/learn/">See guided lessons →</a>'}
    </div><div><h2>From my notebook</h2>
      ${saved.length?`<ul>${saved.slice(0,4).map(s=>`<li><a href="${esc(s.href)}">${esc(s.i.title)}</a><span>${esc(label(s.i))}</span></li>`).join('')}</ul>`:'<p>Save an experiment in Study to reopen it here with your observations.</p>'}
      <a href="/notebook/">Open my notebook →</a>
    </div></section>`;
  drawMap(focus);
  $('kd-select').onchange=e=>navigate(find(e.target.value),false);
  $('kd-map').onclick=e=>{
    const target=e.target.closest('button[data-center]');
    if(target)navigate(find(target.dataset.center),true);
  };
}
render();
if(location.hash==='#map')requestAnimationFrame(()=>$('map').scrollIntoView());
window.addEventListener('popstate',()=>drawMap(startPoint()));
window.addEventListener('pageshow',e=>{if(e.persisted)render()});
window.addEventListener('storage',e=>{if(!e.key||/^knovay\.(study|pair)\.v1:|^kv-learn/.test(e.key))render()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&day!==today())render()});
