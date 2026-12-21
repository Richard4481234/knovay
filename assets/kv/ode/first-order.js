import { jobRunner } from '../calc3d/jobs.js';
import { browserStorage } from '../learn/progress.js';
import { createLabStore } from '../learn/labstore.js';
import { investigations } from '../la/ui.js';
import { compute } from './geometry.js';
import { explain, examples, tasks } from './guide.js';
import { draw, locate } from './drawing.js';
import { comparison } from './compare.js';

export function firstOrder(root,nav,url){
const mode = root.dataset.ode, presets = examples[mode], task = tasks[mode];
const $ = selector => root.querySelector(selector);
const field = (name,label,lo,hi) => `<label>${label}<input name="${name}" ${lo === undefined ?
  'type="text" maxlength="110" autocomplete="off" spellcheck="false"' :
  `type="number" min="${lo}" max="${hi}" step="0.01"`}></label>`;
const pair = id => `<fieldset class="ode-pair" data-point="${id}"><legend>Point ${id}</legend>
  <b aria-hidden="true">${id}</b>${field(id+'x','x',-5,5)}${field(id+'y','y',-4,4)}</fieldset>`;
const options = presets.map((p,i)=>`<option value="${i}">${p.label}</option>`).join('');
const formulas = mode === 'e1' ? field('src','Slope  f(x, y)') :
  mode === 'e3' ? `<div class="ode-two">${field('m','M(x, y)')}${field('n','N(x, y)')}</div>` :
  `<div class="ode-two">${field('k','Rate k',.01,3)}${field('cap','Capacity K',.1,10)}${field('q','Input q',-5,5)}</div>`;
root.innerHTML = `<nav aria-label="Differential equations">${nav}</nav>
  <div class="ode-work">
    <div class="ode-figure">
      <div class="ode-graph">
        <div class="ode-formula"></div>
        <div class="ode-plane" role="img" aria-describedby="ode-tips"></div>
        <div class="ode-key"></div>
      </div>
      <p class="ode-hint" id="ode-tips">Drag a point or tap the graph to move A. You can also enter x and y below or use the arrow keys in either field.</p>
    </div>
    <form novalidate>
      <div class="ode-head"><h2>Experiment</h2><button type="reset">Reset</button></div>
      <label>${mode==='e2'?'Model':'Example'}<select name="preset">${options}${mode==='e2'?'':'<option value="-1" disabled>Custom equation</option>'}</select></label>
      ${formulas}
      ${mode!=='e2'?'<small>Use * for products, ^ for powers and functions like sin(x) or exp(y).</small>':''}
      ${pair('A')}
      ${mode==='e1'?`<label class="ode-toggle"><input name="compare" type="checkbox"> Compare with B</label>${pair('B')}`:''}
      ${mode==='e2'?`${field('probe','Probe at x',-5,5)}${field('candidate','Test your formula for y(x)')}<small>Optional. Use x, * for products and exp(x) for eˣ.</small>`:''}
      <div class="ode-actions"><button type="submit">${mode==='e2'?'Check solution':'Calculate'}</button>
      <button type="button" id="ode-stop" disabled>Stop</button></div>
      <p class="ode-status" role="status" aria-atomic="true"></p>
      <div class="ode-result" hidden><strong></strong><p></p></div>
    </form>
  </div>
  <section aria-label="Mathematical explanation" class="ode-explain"></section>
  <section class="ode-try" data-inv="${task.id}"><div class="ode-head"><h2>${task.title}</h2><span class="la-inv-status"></span></div>
    <p>${task.prompt}</p><small></small></section>`;
const form = $('form'), inputs = form.elements, graph = $('.ode-plane'), message = $('.ode-status');
const result = $('.ode-result'), explainBox = $('.ode-explain'), stop = $('#ode-stop'), legend = $('.ode-key');
const slug = root.closest('[data-explorer]').dataset.explorer;
const {storage,persistent} = browserStorage(), progress = createLabStore('calculo-ode', storage);
progress.visit(slug);
function notice() {
  $('.ode-try small').textContent = persistent && progress.status()==='saved' ?
    'Progress is saved in this browser.' : 'Progress is in memory for this visit only.';
}
notice();
const assess = investigations(root,[task],{ done: id=>progress.done(slug,id), complete: id=>{ progress.complete(slug,id); notice(); } },
  () => { message.textContent += ' Investigation complete.'; });
let latest, geometry, description = '', drag, dirty = false;
const compare = comparison(root,mode,(index,keep)=>select(index,true,keep),()=>calculate());
const render = () => draw(graph,geometry,description);
function setState(state,text) {
  root.dataset.state = state;
  const busy = state === 'pending';
  stop.disabled = !busy;
  graph.setAttribute('aria-busy',String(busy));
  message.textContent = text;
}
function clear(text,seeds) {
  // A drag changes the starting point only. Keep the unchanged tangent field
  // in view, but clear every curve and readout until its replacement arrives.
  const ticks = drag && geometry ? geometry.ticks : [];
  geometry = seeds ? { ticks, traces:[], eq:[], vertical:[], seeds } : null;
  description = text;
  $('.ode-formula').textContent = text;
  legend.replaceChildren();
  compare.clear();
  explainBox.replaceChildren();
  result.hidden = true;
  result.querySelector('p').textContent = '';
  render();
}
function fail(error) {
  clear('Check your inputs');
  setState('failed',String(error?.message || error));
}
function node(tag,text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}
function done(answer,request) {
  const j = request.job, { data:d, scene:s } = answer;
  const { label,lead,blocks } = explain(j,answer);
  root.dataset.engine = request.here ? 'local' : 'worker';
  $('.ode-formula').textContent = d.equation;
  const keys = [['A',s.traces[0].points.length===1 ? 'Start A' :
    mode==='e3' ? d.phi ? 'Selected level':'Tangent curve' : 'Solution A']];
  if (j.compare) keys.push(['B',d.info[1].slope===null ? 'Start B' : 'Solution B']);
  if (s.traces.some(t=>t.role==='delay')) keys.push(['delay','Delayed start']);
  if (d.pair && s.traces.length>1) keys.push(['B',`Other start · y(0) = ${3-j.a[1]}`]);
  if (d.hole) keys.push(['B','Unit test loop']);
  if (s.eq.length) keys.push(['eq','Equilibrium']);
  if (s.probe) keys.push(['probe','Probe']);
  if (s.vertical.length) keys.push(['pole',mode==='e2'?'Solution pole':'Excluded line']);
  if (s.hole) keys.push(['hole','Excluded origin']);
  legend.replaceChildren(...keys.map(([id,name])=>{ const el=node('span',name); el.dataset.key=id; return el; }));
  geometry = s;
  description = [d.equation,'x from −5 to 5 and y from −4 to 4. Short lines show local tangent directions.',
    ...s.seeds.map((p,i)=>`${i?'B':'A'} at (${p.join(', ')}).`),label,lead,blocks.at(-1)[1]].join(' ');
  render();
  compare.render(d,j);
  result.hidden = false;
  result.querySelector('strong').textContent = label;
  result.querySelector('p').textContent = lead;
  explainBox.replaceChildren(...blocks.map(([title,copy])=>{
    const part = document.createElement('section');
    part.append(node('h3',title),node('p',copy));
    return part;
  }));
  setState('completed', d.candidate ? 'Formula check — '+blocks[0][1].split('. ')[0]+'.' :
    mode==='e3' ? label+'.' : mode==='e2' ? 'Solution check — '+d.solution.status+'.' :
    d.info.some(p=>p.slope===null) ? 'Undefined starting slope. Check the domain.' : 'Updated the field and starting slopes.');
  assess({ ...j, result:d },dirty);
}
const runner = jobRunner(url,compute,{ onDone:done, onError:fail });
function getPoint(id) {
  return ['x','y'].map(axis=>inputs[id+axis].valueAsNumber);
}
function putPoint(id,point) {
  inputs[id+'x'].value=point[0]; inputs[id+'y'].value=point[1];
}
function calculate(user=true) {
  dirty=user;
  const j = { mode, a:getPoint('A') };
  if (mode==='e1') {
    j.src = inputs.src.value;
    j.delay=compare.delay();
    j.compare = inputs.compare.checked;
    $('[data-point="B"]').hidden = !j.compare;
    if (j.compare) j.b=getPoint('B');
  } else if (mode==='e2') {
    j.model = presets[inputs.preset.value].model;
    for (const k of ['k','cap','q','probe']) j[k]=inputs[k].valueAsNumber;
    j.candidate=inputs.candidate.value;
  } else { j.m=inputs.m.value; j.n=inputs.n.value; }
  const seeds = j.compare?[j.a,j.b]:[j.a];
  latest = j;
  clear('Calculating…',seeds.every(p=>p.every(Number.isFinite) && Math.abs(p[0])<=5 && Math.abs(p[1])<=4) ? seeds : null);
  setState('pending','Calculating…');
  runner.request(j);
}
function select(i,user,keep=false) {
  const p=presets[i];
  inputs.preset.value=i;
  if (!keep) putPoint('A',p.a);
  if (mode==='e1') {
    inputs.src.value=p.src;
    root.querySelector('.ode-pairing input').value=1;
    inputs.compare.checked=p.compare!==false;
    putPoint('B',p.b);
  } else if (mode==='e2') {
    const linear = ['linear','ramp','variable'].includes(p.model);
    inputs.k.parentElement.firstChild.nodeValue=linear?'Coefficient p':'Rate k';
    inputs.k.min=linear?-3:.01;
    for (const k of ['k','cap','q']) {
      inputs[k].parentElement.hidden=p[k]===undefined;
      inputs[k].value=p[k]??'';
    }
    inputs.probe.value=1;
    inputs.candidate.value='';
  } else { inputs.m.value=p.m; inputs.n.value=p.n; }
  calculate(user);
}
form.addEventListener('reset',e=>{ e.preventDefault(); select(Math.max(0,Number(inputs.preset.value)),false); });
form.addEventListener('submit',e=>{ e.preventDefault(); calculate(); });
form.addEventListener('input',e=>{
  if (e.target===inputs.preset) { select(Number(e.target.value),true); return; }
  if (['src','m','n'].includes(e.target.name)) inputs.preset.value='-1';
  calculate();
});
stop.addEventListener('click',()=>{
  runner.cancel();
  clear('Calculation stopped');
  setState('cancelled','Stopped. Calculate to try again.');
  form.querySelector('[type="submit"]').focus();
});
graph.addEventListener('pointerdown',e=>{
  if (!e.isPrimary || e.button!==0) return;
  const p=locate(graph,e.clientX,e.clientY);
  const dist = q=>Math.hypot(q[0]-p[0],q[1]-p[1]);
  const b = latest?.compare && dist(latest.b)<.62 && dist(latest.b)<dist(latest.a);
  drag = { id:e.pointerId, name:b?'B':'A' };
  graph.setPointerCapture(e.pointerId);
  move(e);
});
function move(e) {
  if (drag?.id!==e.pointerId) return;
  const p = locate(graph,e.clientX,e.clientY);
  if (getPoint(drag.name).every((v,i)=>v===p[i])) return;
  putPoint(drag.name,p);
  calculate();
}
graph.addEventListener('pointermove',move);
graph.addEventListener('pointerup',move);
graph.addEventListener('lostpointercapture',()=>{ drag=null; });
new ResizeObserver(render).observe(graph);
window.addEventListener('pagehide',()=>runner.dispose());
window.addEventListener('pageshow',e=>{ if (e.persisted) calculate(false); });
select(0,false);
}
