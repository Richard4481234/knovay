import { jobRunner } from '../calc3d/jobs.js';
import { browserStorage } from '../learn/progress.js';
import { createLabStore } from '../learn/labstore.js';
import { investigations } from '../la/ui.js';
import { compute } from './geometry.js';
import { locate } from './drawing.js';
import { val } from './dynamics-guide.js';
import { END, RATE, stabilityNames } from './systems.js';
import { cases, goal, phaseWords, spectralText, linear, pair } from './phase-guide.js';
import { inside, phasePlot } from './phase-plot.js';

const keys=['a','b','c','d','x0','y0'];
function input(key,title,max){
  return `<label>${title}<input name="${key}" type="number" min="-${max}" max="${max}" step=".01"></label>`;
}
const options=[['arrows','Vector field'],['neighbors','Nearby paths'],['eigen','Eigenlines'],['clines','Nullclines']];
export function phaseLab(root,nav,url){
  root.classList.add('dyn','phase');
  root.innerHTML=`<nav aria-label="Differential equations">${nav}</nav>
    <div class="ode-work">
      <div class="ode-figure">
        <div class="ph-switches">${options.map(([id,name])=>`<label class="ode-toggle"><input type="checkbox" name="${id}" ${id==='clines'?'':'checked'}>${name}</label>`).join('')}</div>
        <div class="ode-graph"><div class="ode-formula">Calculating…</div>
          <div class="ode-plane" role="img" aria-describedby="ph-help"></div><div class="ode-key"></div>
        </div>
        <div class="dyn-inspect"><button type="button" class="dyn-play" disabled>Play</button>
          <label>Inspect time <span class="dyn-time"></span><input type="range" name="inspect" min="0" max="${END*RATE}" aria-label="Inspect time" disabled></label>
          <button type="button" class="ph-rewind" disabled>Start</button></div>
        <div class="dyn-readout">${['x(t)','y(t)','Distance to origin'].map(s=>`<div><span>${s}</span><strong></strong></div>`).join('')}</div>
        <p class="dyn-caution"></p>
        <p class="ode-hint" id="ph-help">Drag the gold start or tap a new point. You can also enter both coordinates. Arrows show direction. The moving ring follows physical time.</p>
      </div>
      <form novalidate>
        <div class="ode-head"><h2>Experiment</h2><button type="reset">Reset</button></div>
        <label>Example<select name="preset">${cases.map(([name],i)=>`<option value="${i}">${name}</option>`).join('')}</select></label>
        <fieldset class="ph-input"><legend>System matrix A</legend><div class="ode-two">${keys.slice(0,4).map((k,i)=>input(k,['a₁₁','a₁₂','a₂₁','a₂₂'][i],6)).join('')}</div></fieldset>
        <div class="ode-two">${input('x0','Initial x(0)',5)}${input('y0','Initial y(0)',4)}</div>
        <div class="ph-class"><h3></h3><strong></strong><p></p><div class="ph-facts"></div></div>
        <div class="ode-actions"><button type="submit">Calculate</button><button type="button" id="ode-stop" disabled>Stop</button></div>
        <p class="ode-status" role="status" aria-atomic="true"></p>
      </form>
    </div>
    <section class="ph-solution" hidden><div><h2>State transition at <span></span></h2>
      <p>u(t) = exp(tA) u(0)</p><div class="ph-product" aria-label="Matrix exponential times starting column">
      ${[4,2,2].map((n,i)=>`${['','×','='][i]}<div class="ph-matrix" role="group" aria-label="${['Matrix exponential','Initial column','Solution column'][i]}">${'<span></span>'.repeat(n)}</div>`).join('')}</div>
      <small>Values are rounded for display. For rapidly separating modes, multiplying the rounded entries can lose precision.</small></div>
      <div class="ph-links"><h2>Explore in Linearia</h2><p>Send this matrix to either explorer.</p>
        <a target="_blank" rel="noopener noreferrer">Eigenvalues and eigenvectors ↗</a>
        <a target="_blank" rel="noopener noreferrer">Matrix transformations ↗</a><small></small></div>
    </section>
    <div class="ode-explain"></div><section class="ode-try" data-inv="${goal.id}">
      <div class="ode-head"><h2>${goal.title}</h2><span class="la-inv-status"></span></div>
      <p>${goal.prompt}</p><small></small></section>`;
  const $=s=>root.querySelector(s), all=s=>[...root.querySelectorAll(s)];
  const form=$('form'), inputs=form.elements, plane=$('.ode-plane'), slider=$('[name=inspect]');
  const play=$('.dyn-play'), rewind=$('.ph-rewind'), status=$('.ode-status'), stop=$('#ode-stop'),panel=$('.ph-class');
  const slug=root.closest('[data-explorer]').dataset.explorer;
  const {storage,persistent}=browserStorage(), store=createLabStore('calculo-ode',storage);
  store.visit(slug);
  function notice(){$('.ode-try small').textContent=persistent&&store.status()==='saved'?'Progress is saved in this browser.':'Progress lasts for this visit.';}
  notice();
  const assess=investigations(root,[goal],{done:id=>store.done(slug,id),complete:id=>{store.complete(slug,id);notice();}},
    ()=>{status.textContent+=' Investigation complete.';});
  let data,marker,frame=0,at=RATE,drag=null;
  const cells=all('.ph-matrix span'), readings=all('.dyn-readout strong');
  function pause(){
    cancelAnimationFrame(frame);frame=0;play.textContent='Play';
  }
  function state(name,msg){
    root.dataset.state=name;status.textContent=msg;
    plane.setAttribute('aria-busy',String(name==='pending'));
    stop.disabled=name!=='pending';
    play.disabled=rewind.disabled=slider.disabled=name!=='completed';
  }
  function clear(){
    pause();data=marker=null;panel.hidden=true;$('.ph-solution').hidden=true;
    plane.replaceChildren();plane.setAttribute('aria-label','No active phase portrait');
    for(const tag of ['.ode-key','.ode-formula','.dyn-time','.dyn-caution','.ode-explain'])$(tag).replaceChildren();
    readings.forEach(x=>x.textContent='—');
  }
  function inspect(i){
    if(!data||!marker)return;
    at=i;slider.value=i;
    const r=data.rows[i],time='t = '+val(r.t);
    $('.dyn-time').textContent=time;$('.ph-solution h2 span').textContent=time;
    [...r.point,r.norm].forEach((v,k)=>readings[k].textContent=val(v));
    [...r.matrix.flat(),...data.seed,...r.point].forEach((v,k)=>cells[k].textContent=val(v));
    const note=!inside(r.point)?'Outside the plot. The numerical readout continues.':data.fixed?'This starting point is an equilibrium.':'';
    $('.dyn-caution').textContent=note;
    const desc=time+', state '+pair(r.point)+', distance '+val(r.norm)+'. '+note;
    slider.setAttribute('aria-valuetext',desc);
    marker(r.point,data.type+'. Initial state '+pair(data.seed)+'. '+desc);
  }
  function redraw(){
    if(!data)return;
    const show=Object.fromEntries(options.map(([id])=>[id,$('[name='+id+']').checked]));
    const entries=[['A','Trajectory'],['probe','Start']];
    if(show.eigen&&data.dirs.length&&!data.scalar)entries.push(['eq','Eigenline']);
    if(show.clines){
      if(data.nullclines[0])entries.push(['blue','x′ = 0']);
      if(data.nullclines[1])entries.push(['pole','y′ = 0']);
    }
    if(data.rank===1)entries.push(['fixed','Equilibria']);
    $('.ode-key').innerHTML=entries.map(([k,s])=>`<span data-key="${k}">${s}</span>`).join('');
    marker=phasePlot(plane,data,show);
    inspect(at);
  }
  function complete(d,r){
    data=d;root.dataset.engine=r.here?'local':'worker';
    const divider=document.createElement('span'),second=document.createElement('span');
    divider.textContent='     ·     ';second.textContent='y′ = '+linear(...d.A[1]);
    $('.ode-formula').replaceChildren('x′ = '+linear(...d.A[0]),divider,second);
    panel.hidden=false;panel.dataset.stability=d.stability;
    $('.ph-class h3').textContent=d.type;
    $('.ph-class strong').textContent=stabilityNames[d.stability]+(d.stability==='neutral'?' · no attraction to the origin':'');
    $('.ph-class p').textContent='λ = '+spectralText(d);
    $('.ph-facts').textContent='Trace '+d.trace+'    ·    det '+d.det+'    ·    Δ '+d.delta;
    $('.ode-explain').replaceChildren(...phaseWords(d).map(([title,words])=>{
      const section=document.createElement('section'),h=document.createElement('h3'),p=document.createElement('p');
      h.textContent=title;p.textContent=words;section.append(h,p);return section;
    }));
    $('.ph-solution').hidden=false;
    all('.ph-links a').forEach((a,i)=>{a.href=i?d.links.transform:d.links.eigen;});
    $('.ph-links small').textContent=d.links.zero?'The zero vector has no direction. The eigenvector explorer starts with its own probe.':'Both links also carry the initial vector. A single application of A gives the initial velocity.';
    redraw();state('completed',d.type+'. '+stabilityNames[d.stability]+'.');
    assess({d},r.job.user);
  }
  const runner=jobRunner(url,compute,{onDone:complete,onError:m=>{clear();state('failed',String(m?.message||m));}});
  function calculate(user=true){
    pause();state('pending','Calculating…');
    panel.hidden=true;
    $('.ph-solution').hidden=true;
    all('.ph-links a').forEach(a=>a.removeAttribute('href'));
    runner.request({mode:'e8',user,...Object.fromEntries(keys.map(k=>[k,inputs[k].valueAsNumber]))});
  }
  function choose(i){
    inputs.preset.value=i;at=RATE;
    keys.forEach((k,n)=>inputs[k].value=cases[i][n+1]);
    calculate(false);
  }
  form.oninput=e=>e.target===inputs.preset?choose(Number(inputs.preset.value)):calculate();
  form.onreset=e=>{e.preventDefault();choose(Number(inputs.preset.value));};
  form.onsubmit=e=>{e.preventDefault();calculate();};
  stop.onclick=()=>{runner.cancel();clear();state('cancelled','Stopped. Calculate to resume.');form.querySelector('[type=submit]').focus();};
  for(const [id] of options)$('[name='+id+']').onchange=redraw;
  slider.oninput=()=>{pause();inspect(slider.valueAsNumber);};
  rewind.onclick=()=>{pause();inspect(0);};
  play.onclick=()=>{
    if(frame){pause();return;}
    const initial=at===END*RATE?0:at;
    let start=null,last=-100;
    play.textContent='Pause';
    function tick(now){
      start??=now;
      const index=Math.min(END*RATE,initial+Math.floor((now-start)*RATE/1000));
      if(now-last>=32||index===END*RATE){inspect(index);last=now;}
      if(index===END*RATE)pause();else frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
  };
  function move(e){
    if(e.pointerId!==drag)return;
    const [x,y]=locate(plane,e.clientX,e.clientY);
    if(inputs.x0.valueAsNumber===x&&inputs.y0.valueAsNumber===y)return;
    inputs.x0.value=x;inputs.y0.value=y;
    calculate();
  }
  plane.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return;
    drag=e.pointerId;plane.setPointerCapture(drag);move(e);
  };
  plane.onpointerup=plane.onpointermove=move;
  plane.onlostpointercapture=()=>{drag=null;};
  new ResizeObserver(redraw).observe(plane);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  window.addEventListener('pagehide',()=>{pause();runner.dispose();});
  window.addEventListener('pageshow',e=>{if(e.persisted)calculate(false);});
  choose(0);
}
