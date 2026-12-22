// No module-scope dependencies. This function runs unchanged in the offline file.
export function startInvestigation(root,d,measure,options={}) {
  const $=id=>root.querySelector('#cx-'+id);
  const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const number=n=>n===null?'Undefined':Math.abs(n)<1e-11?'0':Math.abs(n)<.001||Math.abs(n)>99999?n.toExponential(3):String(Number(n.toFixed(4)));
  const {inputs,trials,outputs,activity,kind}=d;
  const pre=activity[3],exit=activity[4];
  const offline=!options.online;
  const storeKey=(offline?'knovay.offline.pair.v1:':'knovay.pair.v1:')+d.id;
  const valid=arr=>Array.isArray(arr)&&arr.length===inputs.length&&arr.every((n,j)=>{
    const [,low,hi,step]=inputs[j],m=(n-low)/step;
    return Number.isFinite(n)&&n>=low&&n<=hi&&Math.abs(m-Math.round(m))<1e-7;
  });
  const trial=(x,fallback)=>valid(x)?x.slice():fallback.slice();
  let hasStore=true,prior={};
  try{prior=JSON.parse(localStorage.getItem(storeKey))||{};}catch{hasStore=false;}
  const clean=s=>typeof s==='string'?s.slice(0,320).replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,' ').trim():'';
  const requested=options.setup||{};
  const setup=offline||options.resume?prior:requested;
  const task=clean(offline?requested.task:setup.task);
  const reuse=options.resume||offline&&clean(prior.task)===task&&JSON.stringify(prior.initial)===JSON.stringify(requested.runs);
  const init=[0,1].map(i=>trial((options.resume?prior.initial:requested.runs)?.[i],trials[i]));
  let runs=init.map((v,i)=>trial(reuse?prior.runs?.[i]:null,v)),metric=0;
  const choice=x=>[0,1,2].includes(x)?x:null;
  const log=reuse&&Array.isArray(prior.log)?prior.log.filter(r=>Array.isArray(r)&&r.length===2&&r.every(valid)).slice(-60):[];
  let prediction=reuse?choice(prior.prediction):null, finalAnswer=reuse?choice(prior.finalAnswer):null;
  let seen=reuse&&prior.open===true,dirty=false;
  const note=reuse&&typeof prior.note==='string'?prior.note.slice(0,4000):'';
  const inputText=v=>inputs.map((p,i)=>p[4]?p[4][v[i]]:number(v[i])).join(' · ');
  const pair=()=>runs.map(v=>measure(kind,v));
  const question=(name,check,button)=>`<form id="cx-${name}"><fieldset><legend>${esc(check[0])}</legend>
    <div class="cx-choices">${check.slice(1,4).map((s,i)=>`<label><input required type="radio" value="${i}" name="${name}"> ${esc(s)}</label>`).join('')}</div>
    <button class="cx-primary">${button}</button></fieldset></form>`;
  const controls=(side,s)=>`<section class="cx-card" data-side="${s}"><div class="cx-row"><h3><span class="cx-badge">${side}</span> Run ${side}</h3>
    <label>Example <select id="cx-load${s}" aria-label="Example for run ${side}"><option value="">Custom</option>${trials.map((_,i)=>`<option value="${i}">Trial ${i+1}</option>`).join('')}</select></label></div>
    <div id="cx-plot${s}" class="cx-plot"></div>
    <div class="cx-params">${inputs.map(([name,min,max,step,labels],j)=>{
      const id=`cx-v${s}-${j}`;
      return `<div><label for="${id}">${esc(name)}${labels?'':` <output id="cx-val${s}-${j}"></output>`}</label>${labels?
        `<select id="${id}" aria-label="${side} · ${esc(name)}">${labels.map((v,i)=>`<option value="${i}">${esc(v)}</option>`).join('')}</select>`:
        `<input type="range" min="${min}" max="${max}" step="${step}" id="${id}" aria-label="${side} · ${esc(name)}">`}</div>`;
    }).join('')}</div></section>`;
  root.dataset.tone=d.theme;
  root.innerHTML=`<div class="cx-head"><div><div class="cx-tag">${esc(d.subject)} &nbsp; / &nbsp; ${offline?'Offline investigation':'Classroom investigation'}</div><h1>${esc(d.title)}</h1></div>
    <div class="cx-actions">${offline?'':'<a href="/classroom/">All 20 labs</a><a href="/study/?lab='+esc(d.id)+'&amp;mode=learn">Original study view</a><a href="/notebook/">My notebook</a>'}</div></div>
    <p class="cx-intro">${esc(d.inquiry)}</p>
    <div id="cx-task" class="cx-question" ${task?'':'hidden'}><b>Class question</b> <span>${esc(task)}</span></div>
    <div id="cx-saveinfo" class="cx-small" role="status"></div>
    <div class="cx-card cx-predict" id="cx-warmup"><div class="cx-tag">01 &nbsp; Predict before testing</div>
      ${question('prediction',pre,'Record prediction')}<button class="cx-link" id="cx-skip">Explore first</button>
    </div>
    <div id="cx-live" hidden>
      <div class="cx-row"><h2>Compare two runs</h2><div class="cx-actions"><button id="cx-match">Copy A to B</button><button id="cx-reset">Reset pair</button>
      <button id="cx-pin" class="cx-primary">Save experiment</button>${offline?'':'<button id="cx-share">Copy student link</button>'}</div></div>
      <input id="cx-url" aria-label="Link without private responses" readonly hidden><div id="cx-status" role="status"></div>
      <div class="cx-pair">${controls('A',0)}${controls('B',1)}</div>
      <p class="cx-caption" id="cx-caption"></p>
      <div class="cx-card cx-measures"><div>
        <h2>Measurements</h2>
        <table id="cx-results"><thead><tr><th>Quantity</th><th>Run A</th><th>Run B</th><th>B − A</th></tr></thead><tbody></tbody></table>
        <div class="cx-actions"><button id="cx-record">Record pair</button><button id="cx-csv">Export data</button><span class="cx-small" id="cx-count"></span></div>
        </div><div><label for="cx-metric">Compare a measurement</label><select id="cx-metric">${outputs.map((s,j)=>`<option value="${j}">${esc(s)}</option>`).join('')}</select><div id="cx-bars"></div>
        <p class="cx-equation">${esc(d.equation)}</p></div></div>
      <details id="cx-table" class="cx-card"><summary>Recorded trials</summary><div id="cx-history"></div></details>
      <div class="cx-pair">
        <div class="cx-card"><div class="cx-tag">02 &nbsp; Investigate</div><h2>Make a case</h2>
        <p>${esc(d.inquiry)}</p><p>Keep the other settings fixed. Try all three examples and cite two measurements.</p>
        <details><summary>See the mathematics</summary><p>${esc(d.explain)}</p></details>
        <div class="cx-tag">03 &nbsp; Extend</div><p>${esc(d.stretch)}</p>
        <details><summary>Check your explanation</summary><p>${esc(d.solution)}</p></details></div>
        <div class="cx-card"><div class="cx-tag">My notebook</div><h2><label for="cx-notes">What changed?</label></h2>
          <textarea id="cx-notes" rows="4" maxlength="4000" placeholder="My prediction, the two readings and my explanation…"></textarea>
          <div class="cx-actions"><button id="cx-export">Download notes</button><button id="cx-erase" class="cx-link">Clear this entry</button></div>
          <p class="cx-small" id="cx-first"></p>
          <div class="cx-tag">04 &nbsp; Exit check</div>${question('exit',exit,'Check answer')}<p role="status" id="cx-feedback"></p>
        </div>
      </div>
    </div>
    <div id="cx-teach"></div>
    <p class="cx-small">Notes, recorded trials and first answers stay in this browser profile. ${offline?'Download notes before moving the file or changing browsers.':'Links contain the two setups and your class question. Keep personal details out of the question.'}</p>`;
  $('notes').value=note;
  function plot(data) {
    const all=data.flatMap(r=>r.shapes.flatMap(s=>s.points));
    let x0=Math.min(0,...all.map(p=>p[0])),x1=Math.max(0,...all.map(p=>p[0]));
    let y0=Math.min(0,...all.map(p=>p[1])),y1=Math.max(0,...all.map(p=>p[1]));
    if(x1-x0<1e-8){x0-=1;x1+=1;}
    if(y1-y0<1e-8){y0-=1;y1+=1;}
    let kx=376/(x1-x0),ky=184/(y1-y0);
    if(data[0].equal)kx=ky=Math.min(kx,ky);
    const X=x=>240+(x-(x0+x1)/2)*kx, Y=y=>123-(y-(y0+y1)/2)*ky;
    const xy=([x,y])=>X(x).toFixed(3)+','+Y(y).toFixed(3);
    for(const [side,r] of data.entries()){
      const label=side?'B':'A';
      let svg=`<svg viewBox="0 0 480 264" role="img" aria-label="${esc('Run '+label+'. '+r.caption+' '+r.numbers.map((n,j)=>outputs[j]+' '+number(n)).join(', '))}">`;
      for(let i=0;i<=8;i++)svg+=`<path class="cx-grid" d="M${52+47*i} 30V216 M52 ${31+23*i}H428"/>`;
      svg+=`<path class="cx-axes" d="M42 ${Y(0)}H440 M${X(0)} 22V223"/>`;
      for(const {role,points} of r.shapes){
        if(role==='point')continue;
        if(role==='arrow'||role==='second'){
          const [[x,y],[u,v]]=points,angle=Math.atan2(Y(v)-Y(y),X(u)-X(x))*180/Math.PI;
          const len=Math.hypot(X(u)-X(x),Y(v)-Y(y));
          svg+=`<g class="cx-${role}" transform="translate(${xy([u,v])}) rotate(${angle})"><path d="M-${len} 0 H0"/>${len<2?'<circle r="3"/>':`<path d="M0 0L-8 -4L-8 4Z" class="cx-tip"/>`}</g>`;
        }else svg+=`<polyline class="cx-${role}" points="${points.map(xy).join(' ')}"/>`;
      }
      const labels=[];
      for(const {role,points,text} of r.shapes)if(role==='point'){
        const [x,y]=points[0],px=X(x),py=Y(y);
        svg+=`<circle cx="${px}" cy="${py}" r="4.5"/>`;
        if(text){
          let yy=py-10;
          while(labels.some(([xx,j])=>Math.abs(xx-px)<24&&Math.abs(j-yy)<17))yy+=18;
          labels.push([px,yy]);svg+=`<text class="cx-mark" x="${px+6}" y="${yy}">${esc(text)}</text>`;
        }
      }
      const tick=n=>Number(n.toPrecision(3)).toString();
      svg+=`<text x="10" y="17">${esc(r.y)} &nbsp; ${tick(y0)} to ${tick(y1)}</text>
      <text x="${X(x0)}" y="246" text-anchor="middle">${tick(x0)}</text>`;
      if(X(x1)-X(x0)>55)svg+=`<text x="${X(x1)}" y="246" text-anchor="middle">${tick(x1)}</text>`;
      if(X(x1)-X(x0)>235)svg+=`<text x="240" y="246" text-anchor="middle">${esc(r.x)}</text>`;
      else svg+=`<text x="15" y="246">${esc(r.x)} (to ${tick(x1)})</text>`;
      $('plot'+side).innerHTML=svg+'</svg>';
    }
    $('caption').textContent='Shared axes for A and B. '+data[0].caption;
  }
  const canWrite=()=>offline||options.resume||!prior.seen||dirty;
  function persist(explicit=false) {
    if(explicit){
      if(!canWrite()&&!confirm('Replace the earlier classroom entry for this activity?'))return;
      dirty=true;
    }
    $('first').textContent=(prediction===null?'Prediction skipped.':'First prediction · '+pre[prediction+1])+
      (finalAnswer===null?'':'   /   First exit · '+exit[finalAnswer+1]);
    if(!canWrite()){
      $('saveinfo').textContent='Your earlier entry is still in My notebook. Save experiment to replace it.';
      return;
    }
    try{
      localStorage.setItem(storeKey,JSON.stringify({seen:Date.now(),open:seen,initial:init,runs,task,note:$('notes').value,log,prediction,finalAnswer}));
      $('saveinfo').textContent='Saved in this browser.'; hasStore=true;
    }catch{hasStore=false;$('saveinfo').textContent='Storage unavailable. Download notes before leaving.';}
  }
  function download(name,data,type){
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:type+';charset=utf-8'}));
    a.download='Knovay-'+d.id.split('/')[1]+'-'+name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  }
  function initialTask(){return clean($('custom')?.value??task);}
  function url(){
    const params=new URLSearchParams({a:runs[0].join(','),b:runs[1].join(',')});
    if(initialTask())params.set('task',initialTask());
    return location.origin+'/classroom/?lab='+d.id+'#'+params;
  }
  function updateLink(){
    $('url').hidden=true;
    if($('teacherurl')){$('teacherurl').hidden=true;$('message').textContent='';}
    if($('previewLink'))$('previewLink').href=url();
  }
  async function copy(){
    const s=url();
    $('url').hidden=false;$('url').value=s;
    try{await navigator.clipboard.writeText(s);$('status').textContent='Copied both setups and the class question. Notes and answers stay here.';}
    catch{$('url').focus();$('url').select();$('status').textContent='Copy the selected link.';}
  }
  function showHistory(){
    $('count').textContent=log.length+' recorded '+(log.length===1?'pair':'pairs');
    $('history').innerHTML=log.length?log.map((row,i)=>`<article><b>Pair ${i+1}</b> <button class="cx-link" data-recall="${i}" aria-label="Restore pair ${i+1}">Restore</button>${row.map((v,j)=>`<p><b>${j?'B':'A'}</b> &nbsp; ${esc(inputText(v))} → ${measure(kind,v).numbers.map(number).join(' · ')}</p>`).join('')}</article>`).reverse().join(''):'<p>No recorded pairs yet. Record a pair to keep it while testing new values.</p>';
    for(const b of $('history').querySelectorAll('[data-recall]'))b.onclick=()=>{
      runs=log[Number(b.dataset.recall)].map(v=>v.slice());refresh(true);
      $('status').textContent='Restored pair '+(Number(b.dataset.recall)+1)+'.';
    };
  }
  function remember(){
    if(!log.length||JSON.stringify(log.at(-1))!==JSON.stringify(runs)){
      if(log.length===60){$('status').textContent='60 pairs recorded. Download the data before starting a new entry.';return;}
      log.push(runs.map(v=>v.slice()));showHistory();
    }
  }
  const allRows=()=>{
    const rows=log.slice();
    if(JSON.stringify(rows.at(-1))!==JSON.stringify(runs))rows.push(runs);
    return rows.flatMap((pair,k)=>pair.map((v,i)=>[k+1,i?'B':'A',...v.map((n,j)=>inputs[j][4]?.[n]??n),...measure(kind,v).numbers.map(n=>n===null?'undefined':Number(n.toPrecision(12)))]));
  };
  const header=['Pair','Run',...inputs.map(p=>p[0]),...outputs];
  function drawBars(data){
    const vals=data.map(r=>r.numbers[metric]),max=Math.max(...vals.map(Math.abs))||1;
    $('bars').innerHTML=vals.map((v,i)=>{
      const w=Math.abs(v)/max*50;
      return `<div class="cx-bar" data-side="${i}"><b>${i?'B':'A'} · ${number(v)}</b><div>${v===null?'':`<i style="width:${w}%;margin-left:${v<0?50-w:50}%"></i>`}</div></div>`;
    }).join('')+'<span class="cx-small">Center line = 0</span>';
  }
  function refresh(record=false){
    $('status').textContent='';
    updateLink();
    runs.forEach((run,s)=>{
      const index=trials.findIndex(v=>v.every((n,j)=>n===run[j]));
      $('load'+s).value=index<0?'':String(index);
      run.forEach((n,j)=>{
        $('v'+s+'-'+j).value=n;
        const out=$('val'+s+'-'+j);if(out)out.textContent=number(n);
      });
    });
    const data=pair();plot(data);drawBars(data);
    $('results').querySelector('tbody').innerHTML=outputs.map((name,j)=>{
      const [x,y]=data.map(r=>r.numbers[j]);
      return `<tr><th scope="row">${esc(name)}</th><td>${number(x)}</td><td>${number(y)}</td><td>${number(x===null||y===null?null:y-x)}</td></tr>`;
    }).join('');
    if(record)remember();
    persist();
  }
  function show(){
    seen=true;$('warmup').hidden=true;$('live').hidden=false;
    refresh(!log.length);showHistory();
    if(finalAnswer!==null)$('feedback').textContent='Your first answer is saved. Try again for practice.';
  }
  $('prediction').onsubmit=e=>{e.preventDefault();prediction=Number(new FormData(e.currentTarget).get('prediction'));show();};
  $('skip').onclick=show;
  $('exit').onsubmit=e=>{
    e.preventDefault();const answer=Number(new FormData(e.currentTarget).get('exit'));
    if(finalAnswer===null)finalAnswer=answer;
    $('feedback').textContent=(answer===exit[4]?'Correct. ':'Check the explanation and try again. ')+(prediction===null?'':('Your prediction was '+(prediction===pre[4]?'correct. ':'different. ')+'The answer was “'+pre[pre[4]+1]+'”.'));
    persist();
  };
  for(let s=0;s<2;s++){
    $('load'+s).onchange=e=>{if(e.target.value!==''){runs[s]=trials[Number(e.target.value)].slice();refresh(true);}};
    inputs.forEach((p,j)=>{
      const control=$('v'+s+'-'+j);
      control.oninput=()=>{runs[s][j]=Number(control.value);refresh();};
      control.onchange=()=>{runs[s][j]=Number(control.value);refresh(true);};
    });
  }
  $('record').onclick=()=>{remember();persist();};
  $('metric').onchange=e=>{metric=Number(e.target.value);drawBars(pair());};
  $('notes').oninput=()=>persist();
  $('match').onclick=()=>{runs[1]=runs[0].slice();refresh(true);};
  $('reset').onclick=()=>{runs=init.map(v=>v.slice());refresh(true);};
  $('pin').onclick=()=>{remember();persist(true);if(hasStore&&dirty)$('status').textContent='Saved both setups and your notebook.';};
  $('csv').onclick=()=>download('data.csv',[header,...allRows()].map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv');
  $('export').onclick=()=>download('notes.txt',[d.title,task||d.inquiry,$('first').textContent,$('notes').value,'',header.join(' | '),...allRows().map(r=>r.join(' | '))].join('\n'),'text/plain');
  $('erase').onclick=()=>{
    if(!confirm('Clear this classroom entry and its first answers in this browser?'))return;
    try{localStorage.removeItem(storeKey);}catch{}
    if(offline)location.reload();else location.assign('/classroom/?lab='+d.id);
  };
  if(!offline){
    $('share').onclick=copy;
    $('teach').innerHTML=`<aside class="cx-card cx-teach"><div class="cx-tag">For teachers</div><h2>Prepare this activity</h2>
      <label for="cx-custom">Class question (optional)</label>
      <textarea maxlength="320" rows="2" id="cx-custom"></textarea>
      <p class="cx-small">Anyone with the link or file can read this question. Leave out personal details. The first two trials use your current settings. The third is a reference example.</p>
      <div class="cx-actions"><button id="cx-start">Edit A and B</button><a id="cx-previewLink">Student view</a><button id="cx-copy">Copy student link</button>
      <button class="cx-primary" id="cx-offline">Download offline lab</button><button id="cx-sheet">Print worksheet</button>
      <button id="cx-key">Print teacher key</button><a href="/teachers/?lab=${esc(d.id)}#totals">Class totals</a></div><div role="status" id="cx-message"></div>
      <input id="cx-teacherurl" aria-label="Student link" readonly hidden></aside>`;
    $('custom').value=task;
    $('custom').oninput=updateLink;
    $('start').onclick=()=>{if(!seen)show();$('load0').focus();};
    $('copy').onclick=async()=>{
      const path=url();
      $('teacherurl').value=path;$('teacherurl').hidden=false;
      try{await navigator.clipboard.writeText(path);$('message').textContent='Student link copied.';}
      catch{$('teacherurl').select();$('message').textContent='Copy the selected student link.';}
    };
    $('offline').onclick=()=>options.portable({runs,task:initialTask()});
    $('sheet').onclick=()=>options.paper(runs,initialTask(),false);
    $('key').onclick=()=>options.paper(runs,initialTask(),true);
    updateLink();
  }
  if(seen||options.configure)show();
  if(!hasStore)$('saveinfo').textContent='Storage unavailable. Download notes before leaving.';
  if(options.invalid)$('saveinfo').textContent='Invalid parameters were replaced with the original trial values.';
}
