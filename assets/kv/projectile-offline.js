import { flight, question } from './projectile-class.js';

// The portable handout has no imports, trackers or contact with notebook storage on the site.
export function portableExercise(custom) {
  const task=(custom||question).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const inputs=(name,label,min,max,value,unit)=>`<label for="${name}">${label}<output id="${name}Out" for="${name}">${value}${unit}</output></label>
      <input id="${name}" type="range" min="${min}" max="${max}" step="1" value="${value}">`;
  const controls=(i,value)=>`<fieldset><legend><i class="line ${i}"></i>Launch ${i}</legend>
      ${inputs('angle'+i,'Angle',10,80,value,'°')}${inputs('height'+i,'Start height',0,10,0,' m')}</fieldset>`;
  const options=(name,values)=>values.map(v=>`<label class="radio"><input type="radio" name="${name}" required value="${v}">${v==='tie'?'Same range':v+'°'}</label>`).join('');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>Which angle wins? | Knovay</title>
<style>
*{box-sizing:border-box} [hidden]{display:none!important}
body{margin:0;color:#112b43;background:#f2f5f7;font:16px/1.45 system-ui,sans-serif;--navy:#0d263e;--gold:#ffbe4b;--blue:#124e80;--muted:#4d6578}
header{background:var(--navy);color:white}header div,main{width:min(1120px,93%);margin:auto}header div,.row,.controls label,.player,.buttons,.score{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px}
header div{min-height:62px;padding-block:10px}header b{font:700 25px Georgia,serif;letter-spacing:-1px}header b:before{content:'↗';color:var(--gold);margin-right:8px}
header span,.small,.tag{font-size:14px;font-weight:600}.tag{font-size:12px;text-transform:uppercase;letter-spacing:.105em;color:var(--blue);margin:0}
header span:last-child{margin-left:auto;color:#c7def0}.small{color:var(--muted)}main{padding:clamp(22px,4vh,46px) 0 38px}
h1,h2,h3{font-family:Georgia,serif;letter-spacing:-.025em;line-height:1.15}h1{margin:7px 0 8px;font-size:clamp(2.2rem,4vw,3.25rem)}h2{margin:8px 0 14px;font-size:clamp(1.4rem,3vw,1.95rem)}
p{margin:0 0 12px}.row{justify-content:space-between}.row p,.buttons p,.score p{margin:0}
#begin,.workspace,.bottom,.controls{display:grid;gap:18px;align-items:start;grid-template-columns:minmax(0,1.6fr) minmax(300px,1fr)}
#begin{margin-top:27px;align-items:stretch}
.panel,.stage,.intro{border-radius:16px;overflow:hidden;background:#fff;border:1px solid #ccd6de}
.panel{padding:clamp(15px,2vw,24px)}.stage,.intro{background:var(--navy);color:white;border:0}
.intro{display:grid;align-content:center;padding:clamp(16px,2.5vw,34px)}
svg{display:block;width:100%;height:auto}svg text{fill:#c6daec;font:18px system-ui,sans-serif}.grid{stroke:#2b4962;stroke-width:1}
button,input,textarea{font:inherit}button{cursor:pointer;min-height:42px;background:white;color:var(--blue);border:1px solid #aec0ce;border-radius:8px;font-size:15px;font-weight:660;padding:9px 14px}button:hover{border-color:#0f4f80;background:#e0effa}
button.primary,button[aria-pressed=true]{background:var(--blue);color:#fff;border-color:var(--blue)}button.primary:hover,button[aria-pressed=true]:hover{background:#0d385e}
:focus-visible{outline:3px solid #d98611;outline-offset:3px}input{accent-color:#125589}fieldset{border:0;padding:0;margin:0;min-width:0}legend{font-weight:700;padding:0}
.radio{display:flex;align-items:center;gap:10px;border:1px solid #cbd6df;border-radius:9px;margin:9px 0;padding:12px;cursor:pointer;font-weight:650}
.radio:has(:checked){border-color:var(--blue);background:#edf6ff}.radio input{inline-size:18px;block-size:18px;margin:0}
#begin .primary{width:100%;margin:7px 0 13px}.intro p{font-size:15px;color:#d7e8f6;margin:14px 0 0}
#lab{margin-top:22px}.task{margin:0 0 18px;font-size:1.05rem;padding-left:16px;border-left:4px solid #dc920c;overflow-wrap:anywhere;max-width:930px}
.buttons{gap:8px;margin-bottom:14px}.score{justify-content:space-between;margin-bottom:16px}
.player{padding:12px 16px 16px;flex-wrap:nowrap}.player button{background:var(--gold);color:var(--navy);border:0;min-width:85px}
.player input{min-width:30px;flex:1;accent-color:var(--gold)}.player output{min-width:57px;font-variant-numeric:tabular-nums}
.controls{gap:16px;grid-template-columns:1fr 1fr;margin-bottom:10px}.controls label{justify-content:space-between;gap:4px;font-size:14px;margin:10px 0 2px}
.controls output{font-weight:700}.controls input{width:100%;margin:0;min-height:31px}.controls fieldset:first-child input{accent-color:#127392}.controls fieldset:last-child input{accent-color:#975a0b}
.line{vertical-align:middle;display:inline-block;border-top:3px solid #127392;width:20px;margin-right:6px}.line.B{border-top:3px dashed #a46613}
table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums;font-size:14px}td,th{padding:10px 1px;text-align:right;border-bottom:1px solid #dfe5ec}
th:first-child{text-align:left}thead th{font-weight:600;color:var(--muted);font-size:13px}td:last-child{font-weight:700}.summary{margin-top:16px}
.bottom{margin-top:18px}textarea{width:100%;resize:vertical;border:1px solid #a1b3c3;border-radius:8px;padding:10px;margin:6px 0 12px;min-height:103px}
#end .radio{display:inline-flex;padding:9px;margin:1px 4px 12px 0}#result,#status{font-size:14px;margin:12px 0 0;color:var(--blue);font-weight:600}
#clear{border:none;color:var(--muted);font-weight:500;text-decoration:underline;padding:4px}footer{margin-top:20px;color:var(--muted);font-size:14px}
@media(max-width:860px){#begin,.workspace,.bottom{grid-template-columns:1fr}.workspace .stage{max-width:100%}.intro{padding:14px}.intro svg{max-height:275px}.intro p{font-size:14px}.player{gap:7px;padding:8px 10px 14px}}
@media(max-width:500px){header span:last-child{display:none}.buttons button{flex:1 1 45%;padding:7px;font-size:14px}table,thead th{font-size:12px}.controls{gap:9px}.controls label{font-size:13px}.small{font-size:13px}.player button{min-width:65px;font-size:14px;padding:6px}.controls input{min-height:37px}svg text{font-size:22px}}
</style></head>
<body><header><div><b>Knovay</b><span>AP Physics 1</span><span>Projectile motion &nbsp; / &nbsp; Offline lab</span></div></header>
<main><p class="tag">Kinematics &nbsp; / &nbsp; 5-minute investigation</p><h1>Which angle wins?</h1>
<p>Both balls leave at 20 m/s. Gravity is 9.81 m/s², air resistance is zero, and both land at ground level.</p>
<form id="begin">
  <div class="intro"><svg viewBox="0 0 600 320" role="img" aria-label="Two equal launch velocities, one at 30 degrees and the other at 60 degrees.">
    <defs><pattern id="mesh" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M0 30V0H30" stroke="#304b61" fill="none"/></pattern></defs>
    <rect width="600" height="300" rx="8" fill="url(#mesh)"/><path d="M40 280H580" stroke="#99b8cf" stroke-width="2"/>
    <g fill="none" stroke-width="3"><path d="M187 280 A77 77 0 0 0 176.68 241.5" stroke="#72d9ff"/><path d="M245 280 A135 135 0 0 0 177.5 163.09" stroke="#ffc15c"/>
      <path d="M110 280L335.17 150M311 150L335.17 150L323.17 170.78" stroke="#72d9ff" stroke-width="6"/>
      <path d="M110 280L240 54.83M219.22 66.83L240 54.83L240 78.83" stroke="#ffc15c" stroke-width="6"/></g><circle cx="110" cy="280" fill="white" r="9"/>
    <g style="font-weight:700"><text x="359" y="156" style="fill:#72d9ff;font-size:26px">A · 30°</text><text x="262" y="59" style="fill:#ffc15c;font-size:26px">B · 60°</text></g>
    <text x="575" y="307" text-anchor="end">Ground level</text></svg><p>The arrows have equal lengths. How much of each launch speed points forward?</p></div>
  <section class="panel"><p class="tag">01 &nbsp; / &nbsp; Predict</p><h2>Which ball will travel farther?</h2>
    <fieldset><legend>Both start at ground level.</legend>${options('predict',['30','60','tie'])}</fieldset>
    <button class="primary" type="submit">Record prediction and launch</button><p class="small">You can test your idea before checking the answer.</p></section>
</form>
<div id="lab" hidden>
  <p class="task" id="question">${task}</p>
  <div class="score small"><p id="prediction"></p><p id="progress"></p></div>
  <div class="buttons" aria-label="Experiment setups" role="group"><button id="p0">Level ground</button><button id="p1">Raise 30° only</button><button id="p2">Raise both</button><button id="p3">45° check</button></div>
  <div class="workspace">
    <div class="stage"><svg id="chart" viewBox="0 0 740 476" role="img" aria-label="Two trajectories with shared horizontal and vertical scales"></svg>
      <div class="player"><button id="play">Launch</button><input id="timeline" aria-label="Time in seconds" type="range" min="0" step="any" value="0"><output id="timer" for="timeline"></output></div></div>
    <section class="panel"><p class="tag">02 &nbsp; / &nbsp; Experiment</p><h2>Change a launch</h2><div class="controls">${controls('A',30)}${controls('B',60)}</div>
      <table id="results"><thead><tr><th>Shot</th><th>Start</th><th>Time</th><th>Peak</th><th>Range</th></tr></thead><tbody id="data"></tbody></table>
      <p class="small summary" id="horizontal"></p>
      <p class="small">Both curves use the same axes. Peak height is measured from the ground. Range equals horizontal speed multiplied by flight time.</p>
    </section>
  </div>
  <div class="bottom">
    <section class="panel"><p class="tag">03 &nbsp; / &nbsp; My notebook</p><h2><label for="notes">What did you notice?</label></h2>
      <textarea id="notes" maxlength="4000" placeholder="Use a measured range and a flight time to explain what changed."></textarea>
      <div class="buttons"><button class="primary" id="save">Save in this browser</button><button id="export">Download entry</button><button id="clear">Start over</button></div><p id="status" role="status"></p></section>
    <form id="end" class="panel"><p class="tag">04 &nbsp; / &nbsp; Exit question</p><h2>Which angle maximizes range on level ground?</h2>
      <fieldset><legend>Keep the speed fixed.</legend>${options('exit',['45','60','75'])}</fieldset><button type="submit" class="primary">Check answer</button><p id="result" role="status"></p></form>
  </div>
</div>
<noscript>Open the file in a browser with JavaScript enabled.</noscript>
<footer>This activity runs offline. Entries stay in this browser profile, separate from the Knovay website. Download your entry before moving the file or changing browsers. Use Start over on shared devices.</footer>
</main><script>(${exercise.toString()})(${flight.toString()});</script></body></html>`;
}

// This function is included in the downloaded file, together with flight(). Keep it self-contained.
function exercise(flight) {
  const $=id=>document.getElementById(id);
  const key='knovay.offline.projectile.v1';
  const svg=$('chart');
  const names=['angleA','heightA','angleB','heightB'];
  const presets=[[30,0,60,0],[30,10,60,0],[30,10,60,10],[45,0,60,0]];
  const checked=group=>document.querySelector('input[name="'+group+'"]:checked')?.value;
  const values=()=>names.map(id=>Number($(id).value));
  const task=$('question').textContent;
  let raf=0, timestamp=0, seconds=0, running=false, pair=[], duration=0, first='', last='', visited=[];
  function status(msg) { $('status').textContent=msg; }
  function storeEntry() {
    const record={task,first,last,values:values(),notes:$('notes').value,visited};
    try {localStorage.setItem(key,JSON.stringify(record));status('Saved in this browser.');}
    catch {status('Browser storage unavailable. Download your entry to keep it.');}
  }
  function readEntry() {
    try {
      const r=JSON.parse(localStorage.getItem(key));
      if (!r || r.task!==task || !['30','60','tie'].includes(r.first) || !Array.isArray(r.values) ||
          r.values.length!==4 || !r.values.every(Number.isFinite)) return;
      first=r.first;last=['45','60','75'].includes(r.last)?r.last:'';
      $('notes').value=typeof r.notes==='string'?r.notes.slice(0,4000):'';
      visited=presets.map((_,i)=>i).filter(i=>r.visited?.includes?.(i));
      names.forEach((id,i)=>$(id).value=r.values[i]);
      if (last) document.querySelector('input[name=exit][value="'+last+'"]').checked=true;
      $('begin').hidden=true; $('lab').hidden=false; refresh(false);
      if(last) feedback(last);
      status('Reopened your saved experiment.');
    }catch { /* Storage is optional for an individual file. */ }
  }
  function fmt(x){return x.toFixed(1);}
  const X=x=>55+x*12;
  const Y=y=>409-y*12;
  const position=(p,t)=>[X(p.vx*t),Y(Math.max(0,p.height+p.vy*t-4.905*t*t))];
  function curve(p) {
    const end=position(p,p.time);
    return 'M'+X(0)+' '+Y(p.height)+' Q'+X(p.range/2)+' '+Y(p.height+p.vy*p.time/2)+' '+end.join(' ');
  }
  function draw() {
    let html='<title>Projectile paths on the same axes. Dashed orange is B, solid light blue is A.</title>';
    for(let x=0;x<=55;x+=5){
      html+=`<path class="grid" d="M${X(x)} 25V409"/>`;
      if(x%10===0)html+=`<text x="${X(x)}" y="434" text-anchor="middle">${x}</text>`;
    }
    for(let y=0;y<=30;y+=5){
      html+=`<path class="grid" d="M55 ${Y(y)}H715"/><text x="40" y="${Y(y)+6}" text-anchor="end">${y}</text>`;
    }
    html+='<path stroke="#93b4ca" fill="none" stroke-width="2" d="M55 20V409H715"/><text x="66" y="29">Height (m)</text><text x="375" y="460" text-anchor="middle">Horizontal distance (m)</text>';
    for(const [i,p] of pair.entries()){
      const color=['#72d9ff','#ffc15c'][i], dash=i?'stroke-dasharray="10 7"':'';
      html+=`<path d="${curve(p)}" fill="none" stroke="${color}" stroke-width="3.6" ${dash}/><circle stroke="${color}" fill="#102940" cx="${X(p.range)}" cy="409" r="${i?8:5}" stroke-width="2.4"/>`;
    }
    html+='<circle id="dot0" r="7" fill="#72d9ff" stroke="#102940" stroke-width="2"/><rect id="dot1" width="13" height="13" x="-6.5" y="-6.5" fill="#ffc15c" stroke="#102940" stroke-width="2"/>';
    svg.innerHTML=html;
  }
  function paint() {
    pair.forEach((p,i)=>{
      const [x,y]=position(p,Math.min(p.time,seconds));
      $('dot'+i).setAttribute('transform','translate('+x+' '+y+')');
    });
    $('timer').textContent=seconds.toFixed(2)+' s';
    $('timeline').value=seconds;
  }
  function stop(){
    cancelAnimationFrame(raf);running=false;
    $('play').textContent=seconds>=duration?'Replay':seconds>0?'Resume':'Launch';
  }
  function tick(now){
    seconds=Math.min(duration,seconds+(now-timestamp)/1000);timestamp=now;paint();
    if(seconds>=duration){stop();return;}
    raf=requestAnimationFrame(tick);
  }
  function play(){
    if(running){stop();return;}
    if(seconds>=duration)seconds=0;
    timestamp=performance.now();running=true;$('play').textContent='Pause';
    paint();raf=requestAnimationFrame(tick);
  }
  function refresh(animate) {
    stop();
    const a=values();
    pair=[flight(a[0],a[1]),flight(a[2],a[3])];
    duration=Math.max(...pair.map(p=>p.time));seconds=duration;
    $('timeline').max=duration;stop();
    names.forEach((id,i)=>$(id+'Out').textContent=a[i]+(i%2?' m':'°'));
    $('data').innerHTML=pair.map((p,i)=>`<tr><th>${i?'B':'A'} · ${p.angle}°</th><td>${p.height} m</td><td>${p.time.toFixed(2)} s</td><td>${fmt(p.peak)} m</td><td>${fmt(p.range)} m</td></tr>`).join('');
    presets.forEach((preset,i)=>{
      const on=preset.every((v,j)=>a[j]===v);
      $('p'+i).setAttribute('aria-pressed',on);
      if(on&&!visited.includes(i))visited.push(i);
    });
    $('progress').textContent=visited.length+' of 4 setups tried';
    $('horizontal').textContent='Horizontal speed (20 cos θ)  ·  A '+pair[0].vx.toFixed(2)+' m/s  ·  B '+pair[1].vx.toFixed(2)+' m/s';
    $('prediction').textContent='First prediction  ·  '+(first==='tie'?'Same range':first+'° farther');
    draw();paint();
    if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)play();
  }
  function feedback(value) {
    $('result').textContent=(value==='45'?'Correct. At 45°, sin(2θ) is 1, the maximum possible value.':'Try the 45° check and compare the two ranges on level ground.')+
      (first==='tie'?' Your initial tie prediction was right.':' On level ground the two complementary angles tie.');
  }
  $('begin').onsubmit=e=>{
    e.preventDefault();first=checked('predict');
    $('begin').hidden=true;$('lab').hidden=false;
    refresh(true);storeEntry();$('p0').focus({preventScroll:true});
  };
  $('end').onsubmit=e=>{
    e.preventDefault();const value=checked('exit');if(!last)last=value;feedback(value);storeEntry();
  };
  $('timeline').oninput=()=>{
    seconds=Number($('timeline').value);
    if (duration-seconds<1e-6) seconds=duration;
    stop();paint();
  };
  $('play').onclick=play;
  names.forEach(id=>$(id).oninput=()=>{refresh(false);storeEntry();});
  presets.forEach((preset,i)=>$('p'+i).onclick=()=>{
    names.forEach((id,j)=>$(id).value=preset[j]);refresh(true);storeEntry();
  });
  $('notes').oninput=storeEntry;
  $('save').onclick=storeEntry;
  $('export').onclick=()=>{
    const lines=['Knovay  /  Projectile motion',task,$('prediction').textContent,'First exit response  ·  '+(last?last+'°':'pending'),'','Speed 20 m/s, gravity 9.81 m/s², no drag'];
    for(const i of visited){
      lines.push('',$('p'+i).textContent);
      const a=presets[i];
      for (const p of [flight(a[0],a[1]),flight(a[2],a[3])])lines.push(p.angle+'° from '+p.height+' m  /  '+p.time.toFixed(2)+' s  /  '+fmt(p.range)+' m range');
    }
    lines.push('','Current setup',$('results').innerText,'',$('notes').value);
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}));a.download='Knovay-observations.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  };
  $('clear').onclick=()=>{
    if(!confirm('Erase this file’s saved notes, measurements and first answers?'))return;
    try{localStorage.removeItem(key);}catch{}
    stop();first='';last='';visited=[];$('notes').value='';$('result').textContent='';
    $('begin').reset();$('end').reset();presets[0].forEach((v,i)=>$(names[i]).value=v);
    $('lab').hidden=true;$('begin').hidden=false;
    document.querySelector('input[name=predict]').focus();
  };
  readEntry();
}
