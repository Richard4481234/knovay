// Shared controls for E4 and E5. Moving the inspection cursor reuses completed
// geometry. A parameter edit invalidates both time plots and their readouts.
import { jobRunner } from '../calc3d/jobs.js';
import { browserStorage } from '../learn/progress.js';
import { createLabStore } from '../learn/labstore.js';
import { investigations } from '../la/ui.js';
import { compute } from './geometry.js';
import { GRIDS, NAMES } from './methods.js';
import { timeline, timeAt } from './timeline.js';
import { presets, challenges, motionWords, numericalWords, physica, val } from './dynamics-guide.js';

const editor=(id,title,min,max,step=.01)=>`<label>${title}<input type="number" name="${id}" step="${step}" min="${min}" max="${max}"></label>`;
const keys=(entries)=>entries.map(([style,text])=>`<span data-key="${style}">${text}</span>`).join('');
const controls=`<div class="ode-two">${editor('lambda','Rate λ',-40,-.01,.01)}${editor('y0','Initial y(0)',0,4,.01)}</div>
  <label>Step size h <span class="dyn-h"></span><input type="range" name="grid" aria-label="Step size" min="0" max="6" step="1"></label>
  <div class="ode-two"><button type="button" data-grid="-1">Halve h</button><button type="button" data-grid="1">Double h</button></div>
  <div class="dyn-gains"></div>`;
const parameters=`<div class="ode-two">
  ${editor('m','Mass m · kg',.5,5)}${editor('k','Spring k · N/m',.1,100)}
  ${editor('c','Damping c · N·s/m',0,30)}${editor('F','Force F₀ · N',0,10)}
  ${editor('w','Drive Ω · rad/s',.1,12)}<button type="button" class="dyn-match">Match ω₀</button>
  ${editor('x0','Position x₀ · m',-5,5)}${editor('v0','Velocity v₀ · m/s',-8,8)}
  </div><div class="dyn-roots"></div>`;

export function dynamics(root,nav,url){
  const mode=root.dataset.ode, numeric=mode==='e4', list=presets[mode], task=challenges[mode];
  const slug=root.closest('[data-explorer]').dataset.explorer;
  root.classList.add('dyn');
  root.innerHTML=`<nav aria-label="Differential equations">${nav}</nav><div class="ode-work">
    <div class="ode-figure">
      ${numeric?`<div class="dyn-views" aria-label="Graph quantity" role="group">
        <button type="button" data-view="value" aria-pressed="true">Solutions</button>
        <button type="button" data-view="local" aria-pressed="false">Local error</button>
        <button type="button" data-view="global" aria-pressed="false">Global error</button>
      </div>`:''}
      <div class="ode-graph">
        <div class="ode-formula">Calculating…</div>
        <div class="ode-plane" role="img" aria-describedby="dyn-hint"></div>
        <div class="ode-key"></div>
      </div>
      <div class="dyn-inspect">
        ${numeric?'':'<button type="button" class="dyn-play" disabled>Play</button>'}
        <label>Inspect time <span class="dyn-time"></span><input type="range" name="inspect" min="0" max="1" value="0" step="1" aria-label="Inspect time" disabled></label>
      </div>
      <div class="dyn-readout"></div>
      <p class="ode-hint" id="dyn-hint">Tap the graph or use the time slider and arrow keys to inspect a value.</p>
      ${numeric?'<label class="ode-toggle dyn-focus"><input type="checkbox" name="focus">Zoom to the reference range</label>':''}
      <p class="dyn-caution"></p>
    </div>
    <form novalidate>
      <div class="ode-head"><h2>Experiment</h2><button type="reset">Reset</button></div>
      <label>Example<select name="preset">${list.map((p,i)=>`<option value="${i}">${p.label}</option>`).join('')}</select></label>
      ${numeric?controls:parameters}
      <div class="ode-actions"><button type="submit">Calculate</button><button type="button" id="ode-stop" disabled>Stop</button></div>
      <p class="ode-status" role="status" aria-atomic="true"></p><div class="dyn-bridge"></div>
    </form></div>
    <section class="ode-explain" aria-label="Mathematical explanation"></section>
    <section class="ode-try" data-inv="${task.id}"><div class="ode-head"><h2>${task.title}</h2><span class="la-inv-status"></span></div>
    <p>${task.prompt}</p><small></small></section>`;
  const $=s=>root.querySelector(s), all=s=>[...root.querySelectorAll(s)];
  const form=$('form'), inputs=form.elements, plane=$('.ode-plane'), inspect=$('[name=inspect]'), play=$('.dyn-play');
  const focus=$('[name=focus]'), status=$('.ode-status'), stop=$('#ode-stop'), readout=$('.dyn-readout');
  const {storage,persistent}=browserStorage(), store=createLabStore('calculo-ode',storage);
  store.visit(slug);
  function notice(){$('.ode-try small').textContent=persistent&&store.status()==='saved'?'Progress is saved in this browser.':'Progress lasts for this visit.';}
  notice();
  const assess=investigations(root,[task],{done:id=>store.done(slug,id),complete:id=>{store.complete(slug,id);notice();}},
    ()=>{status.textContent+=' Investigation complete.';});
  let data,plot,view='value',frame=0,drag=null,desired=numeric?4:0,tuned=false;
  const info=$('.ode-explain'), summary=$(numeric?'.dyn-gains':'.dyn-roots'), formula=$('.ode-formula');
  function pause(){
    cancelAnimationFrame(frame);frame=0;
    if(play)play.textContent='Play';
  }
  function setState(state,message){
    root.dataset.state=state;
    status.textContent=message;
    plane.setAttribute('aria-busy',String(state==='pending'));
    stop.disabled=state!=='pending';
    inspect.disabled=state!=='completed';
    if(play)play.disabled=inspect.disabled;
  }
  function invalidate(text) {
    pause(); data=plot=null;
    formula.textContent=text;
    plane.replaceChildren();plane.setAttribute('aria-label',text);
    for(const sel of ['.dyn-readout','.dyn-time','.dyn-bridge','.ode-explain','.ode-key','.dyn-caution'])$(sel).replaceChildren();
    summary.replaceChildren();
  }
  function fail(error){invalidate('Check your inputs');setState('failed',String(error?.message||error));}
  function inspectAt(index){
    if(!data||!plot)return;
    index=Math.min(data.rows.length-1,Math.max(0,index));
    inspect.value=index;
    const r=data.rows[index], time=val(r.t)+(numeric||data.general?'':' s');
    desired=r.t;
    let desc;
    $('.dyn-time').textContent='t = '+time;
    if(numeric){
      const v=r.values;
      readout.innerHTML=`<table><caption>At t = ${time} · reference y ≈ ${val(r.y)}</caption>
        <thead><tr><th>Method</th><th>Value</th><th>Local error</th><th>Global error</th></tr></thead>
        <tbody>${v.map((s,i)=>`<tr><th scope="row">${NAMES[i]}</th><td>${val(s.value)}</td><td>${val(s.local)}</td><td>${val(s.global)}</td></tr>`).join('')}</tbody></table>`;
      desc=`${data.equation}. At time ${time} the exact value is about ${val(r.y)}. ${v.map((s,i)=>NAMES[i]+' '+val(s[view])).join(', ')}. ${view==='value'?'Solution values.':view+' error on a logarithmic scale.'}`;
    } else {
      const metrics=data.general?[['Position y',r.x,''],['Velocity y′',r.v,'']]:
        [['Position',r.x,'m'],['Velocity',r.v,'m/s'],['Force',r.drive,'N']];
      readout.innerHTML=metrics.map(([k,n,u])=>`<div><span>${k}</span><strong>${val(n)} ${u}</strong></div>`).join('');
      desc=`${formula.textContent}. Position and velocity with independent scales. At ${time}, ${readout.innerText.replaceAll('\n',' ')}.`;
    }
    inspect.setAttribute('aria-valuetext',desc);
    plot.draw(r,desc);
  }
  function refresh(){
    if(!data)return;
    plot=timeline(plane,data,view,focus?.checked);
    const notes=[];
    if(numeric){
      $('.dyn-focus').hidden=view!=='value';
      if(view!=='value')notes.push('The log scale groups zero and errors below 10⁻¹⁵ at the bottom. Local error starts after the first step.');
      if(plot.clipCount)notes.push('Some values leave this zoom range. Clear the zoom to see the full traces.');
      if(data.stop.some(v=>v!==null))notes.push('A trace reached the 10⁸ calculation limit. A dash means unavailable.');
      if(data.pole!==null && data.pole<=data.T)notes.push(`Pole at t ≈ ${val(data.pole)}. Points stop before it.`);
      $('.ode-key').innerHTML=keys([...(view==='value'?[['A','Exact']]:[]),['B','Euler'],['eq','Heun'],['rk','RK4']]);
    }
    $('.dyn-caution').textContent=notes.join(' ');
    inspectAt(Math.round(desired/(numeric?data.h:1/80)));
  }
  function done(d,r){
    data=d;
    root.dataset.engine=r.here?'local':'worker';
    let blocks,msg;
    inspect.max=d.rows.length-1;
    if(numeric){
      formula.textContent=d.equation+'     ·     y(0) = '+d.rows[0].y;
      blocks=numericalWords(d);
      msg=`${d.rows.length-1} steps computed. ${d.stop.some(t=>t!==null)?'Magnitude limit reached.':''}`;
      if(d.gains) {
        const grow=d.gains.filter(g=>g.regime==='grow').length;
        const boundary=d.gains.some(g=>g.regime==='boundary');
        const title=grow?'Unstable step':boundary?'Stability boundary':'All three damp errors';
        const tags={decay:'Decays',boundary:'Persists',grow:'Grows'};
        summary.innerHTML=`<h3>${title}</h3><p>Step multiplier R at hλ = ${val(r.job.lambda*d.h)}</p>
          ${d.gains.map((g,i)=>`<div data-regime="${g.regime}"><b>${NAMES[i]}</b><span>${val(g.gain)}</span><strong>${tags[g.regime]}</strong></div>`).join('')}
          <small>When |R| exceeds 1, a small error grows with every step.</small>`;
        msg=title+'. '+msg;
      } else summary.textContent='Inspect the value and errors at any grid point. For this example the decay-mode test is outside scope.';
    } else {
      const copy=motionWords(d);
      formula.textContent=copy.eq;
      blocks=copy.blocks;
      msg=copy.regime+'. Roots '+copy.roots+'.';
      summary.innerHTML=`<h3>${copy.regime}</h3><p>Characteristic roots</p><strong>${copy.roots}</strong>`;
      $('.ode-key').innerHTML=keys([['A',d.general?'y':'Position'],['B',d.general?'y′':'Velocity']]);
      const link=physica(d);
      if (link) {
        const a=document.createElement('a'),note=document.createElement('small');
        a.href=link.href; a.textContent=link.compatible?'Open this setup in Physica ↗':'Open the Physica oscillator ↗';
        a.target='_blank';a.rel='noopener noreferrer';
        note.textContent=link.text;
        $('.dyn-bridge').append(a,note);
      }
    }
    info.replaceChildren(...blocks.map(([title,body])=>{
      const s=document.createElement('section'),h=document.createElement('h3'),p=document.createElement('p');
      h.textContent=title;p.textContent=body;s.append(h,p);return s;
    }));
    refresh();setState('completed',msg);
    assess({d},r.job.user);
  }
  const runner=jobRunner(url,compute,{onDone:done,onError:fail});
  const current=()=>list[Number(inputs.preset.value)];
  function calculate(user=true) {
    const p=current(), job={mode,user,model:p.model,general:!!p.general};
    for(const name of Object.keys(p))if(!['label','model','h','general'].includes(name))job[name]=inputs[name].valueAsNumber;
    if(!numeric){
      job.tuned=tuned;
      inputs.w.readOnly=tuned;
      inputs.w.parentElement.firstChild.nodeValue=tuned?'Ω = ω₀ · approx. rad/s':'Drive Ω · rad/s';
      $('.dyn-match').textContent=tuned?'Unlock Ω':'Match ω₀';
      $('.dyn-match').setAttribute('aria-pressed',String(tuned));
      if(tuned){
        const w=Math.sqrt(job.k/job.m);
        inputs.w.value=Number.isFinite(w)?Number(w.toFixed(4)):'';
      }
    }
    if(numeric){
      job.h=GRIDS[inputs.grid.valueAsNumber];
      $('.dyn-h').textContent=String(job.h);
      inputs.grid.setAttribute('aria-valuetext',String(job.h));
      for(const b of all('[data-grid]'))b.disabled=!GRIDS[inputs.grid.valueAsNumber+Number(b.dataset.grid)];
    }
    invalidate('Calculating…');
    setState('pending','Calculating…');
    runner.request(job);
  }
  function choose(i){
    const p=list[i];
    inputs.preset.value=i;
    tuned=false;
    for(const el of all('form input[type=number]')){
      el.parentElement.hidden=!(el.name in p);
      if(!el.parentElement.hidden)el.value=p[el.name];
    }
    desired=numeric?4:0;
    if(numeric){
      inputs.grid.value=GRIDS.indexOf(p.h);
      const growth=p.model==='growth';
      inputs.lambda.min=growth ? .01 : -40;inputs.lambda.max=growth?2:-.01;
      focus.checked=false;
      view='value';
      for(const b of all('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===view));
    }else{
      const general=p.general;
      const labels=general?['Coefficient a','Coefficient d','Coefficient b','Initial y(0)','Initial y′(0)']:
        ['Mass m · kg','Spring k · N/m','Damping c · N·s/m','Position x₀ · m','Velocity v₀ · m/s'];
      ['m','k','c','x0','v0'].forEach((key,n)=>{inputs[key].parentElement.firstChild.nodeValue=labels[n];});
      inputs.c.min=general?-4:0;inputs.k.min=general?-10:.1;
      $('.dyn-match').hidden=!!general;
    }
    calculate(false);
  }
  form.oninput=e=>{if(e.target===inputs.preset)choose(Number(e.target.value));else calculate();};
  form.onsubmit=e=>{e.preventDefault();calculate();};
  form.onreset=e=>{e.preventDefault();choose(Number(inputs.preset.value));};
  stop.onclick=()=>{runner.cancel();invalidate('Calculation stopped');setState('cancelled','Stopped. Calculate to try again.');form.querySelector('[type=submit]').focus();};
  inspect.oninput=()=>{pause();inspectAt(inspect.valueAsNumber);};
  function move(e){
    if(!data||drag!==e.pointerId)return;
    inspectAt(Math.round(timeAt(plane,e.clientX,data.T)/(numeric?data.h:1/80)));
  }
  plane.onpointerdown=e=>{
    if(!data||!e.isPrimary||e.button!==0)return;
    pause();drag=e.pointerId;plane.setPointerCapture(drag);move(e);
  };
  plane.onpointermove=plane.onpointerup=move;
  plane.onlostpointercapture=()=>{drag=null;};
  if(numeric){
    for(const b of all('[data-view]'))b.onclick=()=>{
      view=b.dataset.view;
      for(const a of all('[data-view]'))a.setAttribute('aria-pressed',String(a===b));
      refresh();
    };
    for(const b of all('[data-grid]'))b.onclick=()=>{inputs.grid.value=inputs.grid.valueAsNumber+Number(b.dataset.grid);calculate();};
    focus.onchange=refresh;
  }else{
    $('.dyn-match').onclick=()=>{
      tuned=!tuned;
      if(!tuned)inputs.w.value=Math.max(.1,Math.min(12,Number(inputs.w.valueAsNumber.toFixed(2))));
      if(tuned && inputs.F.valueAsNumber===0)inputs.F.value=2;
      calculate();
    };
    play.onclick=()=>{
      if(frame){pause();return;}
      const initial=desired>=data.T?0:desired;
      let start=null,last=-100;
      play.textContent='Pause';
      function tick(now){
        if(!data)return;
        start??=now;
        const t=Math.min(data.T,initial+(now-start)/1000);
        if(now-last>30||t===data.T){inspectAt(Math.round(t*80));last=now;}
        if(t===data.T)pause();else frame=requestAnimationFrame(tick);
      }
      frame=requestAnimationFrame(tick);
    };
    document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  }
  new ResizeObserver(refresh).observe(plane);
  window.addEventListener('pagehide',()=>{pause();runner.dispose();});
  window.addEventListener('pageshow',e=>{if(e.persisted)calculate(false);});
  choose(0);
}
