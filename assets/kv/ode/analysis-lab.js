// E6 and E7 share navigation, keyboard inspection and cancellable calculation.
import { jobRunner } from '../calc3d/jobs.js';
import { browserStorage } from '../learn/progress.js';
import { createLabStore } from '../learn/labstore.js';
import { investigations } from '../la/ui.js';
import { compute } from './geometry.js';
import { timeAt } from './timeline.js';
import { analysisPlot } from './analysis-plot.js';
import { collections, missions, seriesWords, transformWords, radiusLabel } from './analysis-guide.js';
import { val } from './dynamics-guide.js';

const number=(name,title,min,max,step='.01')=>`<label>${title}<input type="number" name="${name}" min="${min}" max="${max}" step="${step}"></label>`;
const initial=number('y0','Value y(a)',-5,5)+number('v0','Slope y′(a)',-5,5);
const seriesControls=`<div class="ode-two">${number('center','Center a',-2,2,.25)}${initial}</div>
  <small>Changing a moves the starting data to a new center.</small>`;
const transformControls=`<label>Time expression f(t)<input name="source" type="text" maxlength="120" spellcheck="false" autocomplete="off"></label>
  <small class="an-help"></small>
  <div class="ode-two">${number('delay','Time delay',0,4,.25)}${number('k','Rate k',0,4)}${number('w','Frequency ω',0,6)}
  ${number('force','Constant input',-5,5)}${initial}</div>`;
function el(tag,text){
  const element=document.createElement(tag);
  element.textContent=text;
  return element;
}
function metric(title,value){
  const m=el('div','');
  m.append(el('span',title),el('strong',value));
  return m;
}
function table(headings,rows){
  const table=el('table','');
  const head=table.createTHead().insertRow();
  for(const h of headings)head.append(el('th',h));
  const body=table.createTBody();
  for(const values of rows){
    const row=body.insertRow();
    for(const value of values)row.insertCell().textContent=value;
  }
  return table;
}

export function analysisLab(root,nav,url){
  const mode=root.dataset.ode, series=mode==='e6', task=missions[mode], list=collections[mode];
  const slug=root.closest('[data-explorer]').dataset.explorer;
  const control=series?'degree':'sigma', inspectTitle=series?'Inspect x':'Inspect time';
  root.classList.add('dyn','analysis');
  root.innerHTML=`<nav aria-label="Differential equations">${nav}</nav>
    <div class="ode-work">
    <div class="ode-figure">
      <div class="an-adjust">
        <button type="button" data-step="-1" aria-label="${series?'Reduce order by two':'Reduce s by one half'}">−</button>
        <label>${series?'Series order N':'Real value of s'}<span class="dyn-h"></span>
          <input type="range" name="${control}" ${series?'min="1" max="24" step="1"':'min="-2" max="6" step="0.1"'}></label>
        <button type="button" data-step="1" aria-label="${series?'Raise order by two':'Raise s by one half'}">+</button>
      </div>
      <div class="ode-graph">
        <div class="ode-formula">Calculating…</div>
        <div class="ode-plane" role="img" aria-describedby="an-hint"></div><div class="ode-key"></div>
      </div>
      <div class="dyn-inspect">
        <label>${inspectTitle}<span class="dyn-time"></span><input type="range" name="inspect" min="0" max="1" step="1" aria-label="${inspectTitle}" disabled></label>
      </div>
      <div class="dyn-readout"></div>
      <p class="ode-hint" id="an-hint">Tap a point or use the inspection slider and arrow keys.</p>
      <p class="dyn-caution"></p>
    </div>
    <form novalidate>
      <div class="ode-head"><h2>Experiment</h2><button type="reset">Reset</button></div>
      <label>${series?'Example':'Example and operation'}<select name="preset">${list.map((p,i)=>`<option value="${i}">${p.label}</option>`).join('')}</select></label>
      ${series?seriesControls:transformControls}
      <div class="an-result"></div>
      ${series?`<div class="dyn-views" role="group" aria-label="Graph quantity">
        <button type="button" data-view="value" aria-pressed="true">Compare curves</button>
        <button type="button" data-view="error" aria-pressed="false">Absolute error</button>
      </div>`:''}
      <div class="ode-actions"><button type="submit">Calculate</button><button type="button" id="ode-stop" disabled>Stop</button></div>
      <p class="ode-status" role="status" aria-atomic="true"></p>
    </form></div>
    <section class="an-details" aria-label="${series?'Coefficient values':'Transform rules'}"></section>
    <section class="ode-explain" aria-label="Mathematical explanation"></section>
    <section class="ode-try" data-inv="${task.id}"><div class="ode-head"><h2>${task.title}</h2><span class="la-inv-status"></span></div>
    <p>${task.prompt}</p><small></small></section>`;
  const $=s=>root.querySelector(s), all=s=>[...root.querySelectorAll(s)], form=$('form'), inputs=form.elements;
  const current=()=>list[Number(inputs.preset.value)];
  const main=$('[name='+control+']'), inspect=$('[name=inspect]'), plane=$('.ode-plane'), stop=$('#ode-stop');
  const status=$('.ode-status'), summary=$('.an-result'), details=$('.an-details');
  const {storage,persistent}=browserStorage(), store=createLabStore('calculo-ode',storage);
  store.visit(slug);
  function notice(){$('.ode-try small').textContent=persistent&&store.status()==='saved'?'Progress is saved in this browser.':'Progress lasts for this visit.';}
  notice();
  const assess=investigations(root,[task],{done:id=>store.done(slug,id),complete:id=>{store.complete(slug,id);notice();}},
    ()=>{status.textContent+=' Investigation complete.';});
  let data,plot,index=0,errorMode=false,drag=null;
  function state(name,message){
    root.dataset.state=name;
    status.textContent=message;
    plane.setAttribute('aria-busy',String(name==='pending'));
    stop.disabled=name!=='pending';
    inspect.disabled=name!=='completed';
  }
  function clear(message){
    data=plot=null;
    plane.replaceChildren();
    plane.setAttribute('aria-label',message);
    $('.ode-formula').textContent=message;
    for(const sel of ['.an-result','.an-details','.ode-explain','.dyn-readout','.dyn-time','.dyn-caution','.ode-key'])$(sel).replaceChildren();
  }
  function fail(error){
    const text=String(error?.message||error);
    clear(text.startsWith('Unresolved')?'Outside the supported rules':'Check your inputs');
    state('failed',text);
  }
  function inspectAt(i,user=false){
    if(!data||!plot)return;
    index=Math.max(0,Math.min(data.rows.length-1,i));
    inspect.value=index;
    const d=data, row=d.rows[index], metrics=series?
      [['Partial sum',val(row.sum)],[d.reference==='RK4 reference'?'RK4':'Solution',val(row.y)],['Difference',val(row.error)]]:
      [['Signal',val(row.y)],['Weighted',val(row.weighted)],['Area · 0 to 8',val(d.area)],['Area · 0 to ∞',d.validAtProbe?val(d.value):'Diverges']];
    $('.dyn-readout').replaceChildren(...metrics.map(m=>metric(...m)));
    const where=series?'x = '+val(row.x):'t = '+val(row.t);
    $('.dyn-time').textContent=where;
    const warnings=[];
    if(series){
      if(row.y===null)warnings.push('Outside the initial ordinary interval. No reference is drawn here.');
      const distance=Math.abs(row.x-d.center);
      if(d.conv.radius!==null&&distance>=d.conv.radius-1e-12){
        if(d.conv.kind==='unresolved')warnings.push('At or beyond the guaranteed disk. Convergence here is unresolved.');
        else warnings.push(distance>d.conv.radius+1e-12?'Outside the radius. The infinite series diverges here.':'On the boundary. The radius alone does not settle convergence.');
      }
      if(errorMode)warnings.push('Differences below 10⁻¹⁴ are grouped at the bottom.');
      if(plot.clipped)warnings.push('Off-scale values are clipped in the graph.');
    }else{
      if(!d.validAtProbe)warnings.push('The infinite integral diverges at this s.');
      if(d.area===null)warnings.push('Numerical area unresolved.');
      warnings.push('The shaded area ends at t = 8. The two graphs use separate scales.');
    }
    $('.dyn-caution').textContent=warnings.join(' ');
    const desc=where+'. '+metrics.map(([k,v])=>k+' '+v).join(', ')+'. '+warnings.join(' ');
    inspect.setAttribute('aria-valuetext',desc);
    plot.draw(index,(series?(errorMode?'Absolute difference. ':'Series and solution. '):'Signal and weighted signal. ')+desc);
    assess({d,row},user);
  }
  function refresh(){
    if(!data)return;
    const d=data;
    const entries=series?(errorMode?[['B','Absolute difference']]:[['A',d.reference],['B','Order '+d.degree]]):
      [['A','Signal'],['B','Weighted'],['positive','Positive area'],['negative','Negative area']];
    if(series){
      entries.push(['eq','Center']);
      if(d.conv.radius!==null)entries.push(['positive',d.conv.kind==='finite'?'Inside radius':'Guaranteed disk']);
      if(d.singular.some(x=>Math.abs(x-d.center)<=d.span))entries.push(['pole','Singular point']);
    }else if(d.delay)entries.push(['eq','Delay']);
    $('.ode-key').replaceChildren(...entries.map(([k,v])=>{const x=el('span',v);x.dataset.key=k;return x;}));
    plot=analysisPlot(plane,d,errorMode);
    inspectAt(index);
  }
  function showDetails(d){
    const open=details.querySelector('details')?.open;
    details.replaceChildren();
    const block=el('details','');
    block.open=!!open;
    if(series){
      const lead=d.terms.slice(0,Math.min(6,d.terms.length)).map(a=>metric(a.name,a.exact));
      const row=el('div','');
      row.className='an-coefficients';
      row.append(...lead);
      block.append(el('summary','All '+d.terms.length+' coefficients and their decimal values'),
        table(['Term','Exact coefficient','Approximation'],d.terms.map(u=>[u.name,u.exact,val(u.value)])));
      details.append(el('h2','Coefficients at a = '+d.center),row);
    }else{
      block.append(el('summary','View the transform of each term before any delay'));
      block.append(d.rules.length?table(['Time function','Laplace transform'],d.rules):el('p','All terms cancel.'));
    }
    details.append(block);
    const words=series?seriesWords(d):transformWords(d);
    $('.ode-explain').replaceChildren(...words.map(([title,copy])=>{
      const section=el('section','');
      section.append(el('h3',title),el('p',copy));
      return section;
    }));
  }
  function complete(d,r){
    data=d;
    root.dataset.engine=r.here?'local':'worker';
    inspect.max=d.rows.length-1;
    let msg;
    if(series){
      $('.ode-formula').textContent=d.eq+'   ·   y('+d.center+') = '+d.y0+(d.first?'':'   ·   y′('+d.center+') = '+d.v0);
      summary.replaceChildren(el('h3','Recurrence'),el('p',d.rec),el('strong',radiusLabel(d)));
      msg='Computed '+d.terms.length+' exact coefficients. '+radiusLabel(d)+'.';
    }else{
      $('.ode-formula').textContent=(d.verified?d.eq:'g(t) = '+d.signal);
      summary.replaceChildren(el('h3',d.verified?'Solution and transform':'Laplace transform'));
      if(d.verified)summary.append(el('p','y(t) = '+d.signal));
      summary.append(el('p',(d.verified?'Y':'G')+'(s) = '+d.transform),el('strong',d.roc));
      const value=d.validAtProbe?'is about '+val(d.value):'diverges';
      const result=el('div','At s = '+d.sigma+' the integral '+value);
      result.className=d.validAtProbe?'an-converges':'an-diverges';
      summary.append(result);
      msg=(d.verified?'Equation and initial data verified. ':'')+d.roc+'. At s = '+d.sigma+' the integral '+value+'.';
    }
    showDetails(d);
    refresh();
    state('completed',msg);
    assess({d,row:d.rows[index]},r.job.user);
  }
  const runner=jobRunner(url,compute,{onDone:complete,onError:fail});
  function calculate(user=true){
    const p=current(), job={mode,user,model:p.model,op:p.op,[control]:main.valueAsNumber};
    for(const input of all('form input'))if(input.name in p)
      job[input.name]=input.type==='number'?input.valueAsNumber:input.value;
    $('.dyn-h').textContent=(series?'N = ':'s = ')+main.value;
    for(const b of all('[data-step]'))b.disabled=b.dataset.step==='-1'?main.value===main.min:main.value===main.max;
    state('pending','Calculating…');
    runner.request(job);
  }
  function views(on){
    errorMode=on;
    for(const b of all('[data-view]'))b.setAttribute('aria-pressed',String((b.dataset.view==='error')===on));
  }
  function choose(i){
    const p=list[i];
    inputs.preset.value=i;
    main.value=p[control];
    index=series?(i===0?420:360):128;
    views(false);
    for(const input of all('form input')){
      input.parentElement.hidden=!(input.name in p);
      if(input.name in p)input.value=p[input.name];
    }
    if(!series){
      inputs.source.parentElement.firstChild.nodeValue=p.op==='inverse'?'Transform in s':'Time expression f(t)';
      inputs.k.parentElement.firstChild.nodeValue=p.op==='damped'?'Damping rate r':'Rate k';
      inputs.y0.parentElement.firstChild.nodeValue='Value y(0)';
      inputs.v0.parentElement.firstChild.nodeValue='Slope y′(0)';
      const help=$('.an-help');
      help.textContent=p.op==='inverse'?'Use simple fractions, shifted powers or a quadratic with rational rates and frequencies. A common exp(−d*s) may delay the result.':
        p.op==='damped'?'Use y″ + 2ry′ + (r² + ω²)y = 0. Set ω to zero for a repeated root.':
        p.op==='relax'?'Use y′ + ky = constant input. Set k to zero for a ramp.':
        'Try t^2, exp(-t)*sin(2*t) or a sum. A delay shifts the result to the right.';
    }
    calculate(false);
  }
  form.oninput=e=>{if(e.target===inputs.preset)choose(Number(e.target.value));else calculate();};
  form.onreset=e=>{e.preventDefault();choose(Number(inputs.preset.value));};
  form.onsubmit=e=>{e.preventDefault();calculate();};
  stop.onclick=()=>{runner.cancel();clear('Calculation stopped');state('cancelled','Stopped. Calculate to try again.');form.querySelector('[type=submit]').focus();};
  main.oninput=()=>calculate();
  for(const b of all('[data-step]'))b.onclick=()=>{
    main.value=String(main.valueAsNumber+Number(b.dataset.step)*(series?2:.5));
    calculate();
  };
  for(const b of all('[data-view]'))b.onclick=()=>{views(b.dataset.view==='error');refresh();};
  inspect.oninput=()=>inspectAt(inspect.valueAsNumber,true);
  function move(e){
    if(!data||drag!==e.pointerId||inspect.disabled)return;
    inspectAt(Math.round(timeAt(plane,e.clientX,data.rows.length-1)),true);
  }
  plane.onpointerdown=e=>{
    if(!data||!e.isPrimary||e.button!==0)return;
    drag=e.pointerId;plane.setPointerCapture(drag);move(e);
  };
  plane.onpointermove=plane.onpointerup=move;
  plane.onlostpointercapture=()=>{drag=null;};
  new ResizeObserver(refresh).observe(plane);
  window.addEventListener('pagehide',()=>runner.dispose());
  window.addEventListener('pageshow',e=>{if(e.persisted)calculate(false);});
  choose(0);
}
