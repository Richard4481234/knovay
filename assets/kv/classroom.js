import { startInvestigation } from './class-board.js';
import { measure } from './class-model.js';

const {experiments,css}=JSON.parse(document.getElementById('cx-data').textContent);
const params=new URLSearchParams(location.search);
const lesson=experiments.find(d=>d.id===params.get('lab'));
const app=document.getElementById('cx-app');
const escape=value=>String(value).replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const encode=x=>JSON.stringify(x).replaceAll('<','\\u003c');
const showNumber=n=>n===null?'Undefined':Math.abs(n)<1e-11?'0':Math.abs(n)<.001||Math.abs(n)>99999?n.toExponential(3):String(Number(n.toFixed(4)));

function makeOffline(d,setup){
  const html=`<!doctype html><html lang="en"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
    <title>${escape(d.title)} | Knovay</title><style>
    body{margin:0;background:#f4f7fa}.mast{background:#0c263e;color:white;padding:16px max(18px,calc((100% - 1134px)/2));font:700 22px Georgia,serif}
    .mast span{color:#ffbf53}.mast small{font:600 14px system-ui;margin-left:12px}
    ${css}</style></head><body><header class="mast"><span>↗</span> Knovay <small>Offline lab</small></header>
    <main id="cx-app" class="cx"><noscript>Open this file in a browser with JavaScript enabled.</noscript></main>
    <script>(${startInvestigation.toString()})(document.getElementById('cx-app'),${encode(d)},${measure.toString()},${encode({setup})});</script></body></html>`;
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
  link.download='Knovay-'+d.id.split('/')[1]+'.html';
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
}

function paper(d,runs,task,isKey) {
  document.getElementById('cx-paper')?.remove();
  const print=document.createElement('section');
  print.id='cx-paper';
  function prompt(check){
    return `<p>${escape(check[0])}</p><p>${check.slice(1,4).map((s,j)=>isKey&&j===check[4]?'<b>✓ '+escape(s)+'</b>':(isKey?'':'○ ')+escape(s)).join(' &nbsp; &nbsp; ')}</p>`;
  }
  const examples=[...runs,d.trials.find(v=>!runs.some(x=>x.every((n,i)=>n===v[i])))||d.trials[2]];
  const rows=examples.map((v,k)=>{
    const results=measure(d.kind,v).numbers;
    return `<tr><td>${'ABC'[k]} &nbsp; ${v.map((n,i)=>escape(d.inputs[i][4]?.[n]??showNumber(n))).join(' / ')}</td>${results.map(n=>`<td>${isKey?showNumber(n):'&nbsp;'}</td>`).join('')}</tr>`;
  }).join('');
  const rule='<div class="cx-rule"></div>';
  print.innerHTML=`<header><b>Knovay</b><span>${escape(d.subject)} &nbsp; / &nbsp; ${isKey?'Teacher key':'Student investigation'}</span></header>
    <h1>${escape(d.title)}</h1>
    ${isKey?'':'<p>Name _______________________________________ &nbsp; Date _______________</p>'}
    <h2>01 &nbsp; Predict</h2>${prompt(d.activity[3])}${isKey?'':rule}
    <h2>02 &nbsp; Compare three trials</h2><p>${escape(d.inquiry)}</p>
    <p>Inputs in order &nbsp; <b>${d.inputs.map(a=>escape(a[0])).join(' / ')}</b>. Use the controls to reproduce C.</p>
    <table aria-label="Trial results"><thead><tr><th>Run and inputs</th>${d.outputs.map(x=>'<th>'+escape(x)+'</th>').join('')}</tr></thead><tbody>${rows}</tbody></table>
    <p>${escape(d.equation)}</p>
    <h2>03 &nbsp; Explain</h2><p${task?' translate="no"':''}>${escape(task||'What changed and what stayed constant? Support your claim with two measurements.')}</p>
    ${isKey?'<p>'+escape(d.explain)+'</p>'+(task?'<p>Check the custom response against the recorded values.</p>':''):rule.repeat(3)}
    <h2>04 &nbsp; Extend</h2><p>${escape(d.stretch)}</p>
    ${isKey?'<p>'+escape(d.solution)+'</p>':rule.repeat(2)}
    <h2>05 &nbsp; Exit check</h2>${prompt(d.activity[4])}
    <footer>${isKey?'Allow for rounding. Inputs A and B come from the current setup.':'Use the online classroom activity or the corresponding offline Knovay file.'}</footer>`;
  document.body.append(print);
  window.print();
}
window.addEventListener('afterprint',()=>document.getElementById('cx-paper')?.remove());
if(lesson){
  document.getElementById('cx-list').hidden=true;
  app.hidden=false;
  document.title=lesson.title+' | Knovay';
  const h=new URLSearchParams(location.hash.slice(1,4200));
  let invalid=false;
  const runs=['a','b'].map((key,index)=>{
    if(!h.has(key))return lesson.trials[index];
    const parts=h.get(key).split(',');
    if(parts.length!==lesson.inputs.length||!parts.every((s,j)=>{
      const [,lo,hi,step]=lesson.inputs[j],v=Number(s),p=(v-lo)/step;
      return /^-?\d+(\.\d+)?$/.test(s)&&Number.isFinite(v)&&v>=lo&&v<=hi&&Math.abs(p-Math.round(p))<1e-7;
    })){invalid=true;return lesson.trials[index];}
    return parts.map(Number);
  });
  const setup={runs,task:h.get('task')||''};
  const options={online:true,setup,invalid,resume:params.get('resume')==='1'&&!location.hash,configure:params.get('teacher')==='1',
    portable:settings=>makeOffline(lesson,settings),
    paper:(values,task,isKey)=>paper(lesson,values,task,isKey)};
  startInvestigation(app,lesson,measure,options);
}
