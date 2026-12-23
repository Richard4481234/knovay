import { $, data, find, esc, launchId, link, share, download, choices, answer, launch } from './study-shared.js';
import { question, fixedPair, handout } from './projectile-class.js';

const selected = find(new URLSearchParams(location.search).get('lab')) || find(launchId);
const options = data.slice().sort((a,b)=>Number(!!b.activity)-Number(!!a.activity)||a.title.localeCompare(b.title));
$('ks-teacher').innerHTML = `<section class="ks-planner">
  <aside class="ks-panel ks-noprint">
    <p class="ks-tag">Activity builder</p>
    <label for="pick">Experiment</label><select id="pick">${options.map(i=>`<option value="${i.id}" ${i===selected ? 'selected' : ''}>${i.activity?'★ ':''}${esc(i.title)} · ${esc(i.subject)}</option>`).join('')}</select>
    <small>Stars mark activities with a worked answer key.</small>
    <p id="paired-option"><a id="paired-lab">Set up a measured comparison and offline lab</a></p>
    <div id="angle-kit"><p><button type="button" id="load-angles">Use 30° vs. 60° activity</button></p>
      <small>Load five trials, a class question and an offline student lab.</small></div>
    <label for="focus">Starting view</label><select id="focus"><option value="learn">Learn</option><option value="challenge">Challenge</option><option value="explore">Explore</option></select>
    <label><input type="checkbox" id="twins"> Compare two runs</label>
    <fieldset id="launch-fields"><legend>Initial launch</legend><div class="ks-numbers">
      <label>Speed (m/s)<input type="number" id="speed" min="1" max="80" step="any" value="20" required></label>
      <label>Angle (°)<input type="number" id="angle" min="1" max="89" step="any" value="30" required></label>
      <label>Height (m)<input type="number" id="height" min="0" max="60" step="any" value="0" required></label>
      <label>Gravity (m/s²)<input type="number" id="g" min="0.01" max="100" step="any" value="9.81" required></label>
    </div><small>Compare uses the complementary angle in run B. Guided questions refer to the stated reference conditions.</small></fieldset>
    <label for="task">Your question (optional)</label><textarea id="task" maxlength="320" rows="3" placeholder="What happens when…"></textarea>
    <small>This text travels in the link. Leave out names and personal information.</small>
    <div class="ks-row"><button id="copy-task" class="ks-solid">Copy student link</button><a id="try-task">Preview</a></div>
    <p id="copy-result" role="status"></p><input id="student-link" readonly hidden aria-label="Student link">
    <div class="ks-row"><button id="print-sheet">Print worksheet</button><button id="print-key">Print answer key</button></div>
    <p id="offline-option" hidden><button type="button" id="offline">Download offline student lab</button>
      <small>Share this single HTML file with students. Open it in a browser. It includes the class question and no answers from your notebook.</small></p>
  </aside>
  <div><article class="ks-sheet ks-panel" id="sheet"></article><article class="ks-sheet ks-panel" id="key" hidden></article></div>
</section>
<section class="ks-panel ks-noprint" id="totals">
  <p class="ks-tag">Optional · class summary</p><h2>Compare the two checks</h2>
  <p>Enter group totals for the same learners, once per activity. No names or individual answers. These different questions give a classroom snapshot. They cannot establish learning gains on their own.</p>
  <div class="ks-numbers"><label>Both checks taken<input id="class-size" type="number" min="1" max="10000" required></label>
  <label>First correct<input id="before" type="number" min="0" required></label>
  <label>Exit correct<input id="after" type="number" min="0" required></label>
  <label>Started (optional)<input id="started" type="number" min="1" max="10000"></label></div>
  <p id="difference" role="status">Enter totals to see the difference in percentage points.</p>
  <button id="report" disabled>Download class summary (CSV)</button> <small>Totals clear on reload or a change of experiment.</small>
</section>`;
const pick = $('pick'), sheet = $('sheet'), key = $('key'), q = $('task');
let url = '', csv = '';
function refresh() {
  const item = find(pick.value), a = item.activity;
  const projectile = item.id === launchId;
  $('ks-teacher').dataset.ksTheme = item.theme;
  $('launch-fields').hidden = !projectile;
  $('angle-kit').hidden = !projectile;
  $('paired-option').hidden = !a;
  $('paired-lab').href='/classroom/?lab='+item.id+'&teacher=1'+(q.value.trim()?'#'+new URLSearchParams({task:q.value.trim()}):'');
  $('student-link').hidden = true;
  $('copy-result').textContent = '';
  const [v,theta,h,g] = ['speed','angle','height','g'].map(id=>$(id).value);
  const left = launch([v,theta,h,g,'ball'].join(','));
  const right = launch([v,Number((90-theta).toFixed(10)),h,g,'ball'].join(','));
  const compare = $('twins').checked;
  url = link(item.id,{mode:$('focus').value,compare,left,right,task:q.value});
  $('try-task').href = url;
  const invalid = projectile && (!left || (compare && !right));
  if (invalid) { $('try-task').removeAttribute('href'); $('copy-result').textContent = 'Complete the launch values within their ranges.'; }
  $('copy-task').disabled = $('print-sheet').disabled = invalid;
  $('print-key').hidden = $('totals').hidden = !a;
  key.hidden = true;
  const classroom = fixedPair(item.id,$('focus').value,left,right,compare);
  $('offline-option').hidden = !classroom;
  if (classroom) {
    const extra = q.value.trim();
    sheet.innerHTML = handout(extra,false) + `<small class="ks-noprint"><a id="sheet-link" href="${esc(url)}">Open the configured experiment</a></small>`;
    key.innerHTML = handout(extra,true);
    return;
  }
  const steps = a?.[1] || ['Choose one quantity to change. Record the starting setup and outcome.','Change that one quantity and repeat. Note what stayed fixed.'];
  sheet.innerHTML = `<p class="ks-tag">${esc(item.subject)} · ${a ? '5 min' : 'Open investigation'}</p>
    <h2>${esc(a?.[0] || item.title)}</h2>
    <p>${esc(item.prompt)}</p>
    ${q.value.trim()?'<p><b>Class question</b> <span translate="no">'+esc(q.value)+'</span></p>':''}
    ${projectile && !invalid ? `<p>Start at ${esc(v)} m/s, ${esc(theta)}°, height ${esc(h)} m, gravity ${esc(g)} m/s².</p>`:''}
    <h3>1 · Predict</h3><p>${a ? esc(a[3][0])+'<br>'+choices(a[3]) : 'Write what you expect and why.'}</p><div class="ks-line"></div>
    <h3>2 · Experiment</h3><ol>${steps.map(s=>'<li>'+esc(s)+'</li>').join('')}</ol>
    <table><thead><tr><th>Run</th><th>Settings</th><th>Result</th></tr></thead><tbody><tr><th>A</th><td></td><td></td></tr><tr><th>B</th><td></td><td></td></tr></tbody></table>
    <h3>3 · Explain</h3><p>Which result supports or challenges your prediction? Give a measurement or a reason.</p><div class="ks-line"></div>
    <h3>4 · Exit question</h3><p>${a ? esc(a[4][0])+'<br>'+choices(a[4]) : 'What would change in a third trial? State one limit of your conclusion.'}</p>
    <div class="ks-line"></div>
    ${invalid ? '' : `<small><a id="sheet-link" href="${esc(url)}">Open the configured experiment</a><br>${esc(location.origin+link(item.id,{mode:$('focus').value,compare,left,right}))}</small>`}`;
  key.innerHTML = a ? `<p class="ks-tag">Teacher key · ${esc(item.title)}</p><h2>${esc(a[0])}</h2>
    <h3>Prediction</h3><p>${esc(a[3][0])} <b>${esc(answer(a[3]))}</b></p>
    <h3>Reasoning</h3><p>${esc(a[2])}</p>
    <h3>Exit question</h3><p>${esc(a[4][0])} <b>${esc(answer(a[4]))}</b></p>
    <h3>Extension</h3><p>${esc(a[5])}</p><p>Accept explanations that name the changed variable and use evidence from both runs. Review custom questions separately.</p>` : '';
}
$('ks-teacher').querySelector('aside').addEventListener('input',refresh);
$('load-angles').onclick = () => {
  if (q.value.trim() && q.value.trim()!==question && !confirm('Replace the current question with the 30° and 60° activity?')) return;
  $('focus').value='learn';
  $('twins').checked=true;
  for (const [id,value] of Object.entries({speed:20,angle:30,height:0,g:9.81})) $(id).value=value;
  q.value=question;
  refresh();
  $('copy-result').textContent='Five trials ready. Edit the class question or download the student lab.';
};
$('offline').onclick = async () => {
  const extra=q.value.trim();
  try {
    const { portableExercise } = await import('./projectile-offline.js');
    download('Knovay-Projectile-Lab.html',portableExercise(extra),'text/html');
    $('copy-result').textContent='Offline lab ready. Open the downloaded file in a browser.';
  } catch {
    $('copy-result').textContent='Could not prepare the offline file. Try again or use the worksheet.';
  }
};
$('copy-task').onclick = async () => { $('copy-result').textContent = await share(url,$('student-link')); };
function print(isKey) {
  document.body.classList.toggle('ks-print-key',isKey);
  key.hidden = !isKey;
  window.print();
}
$('print-key').onclick = () => print(true);
$('print-sheet').onclick = () => print(false);
window.addEventListener('afterprint',()=>{ document.body.classList.remove('ks-print-key'); key.hidden = true; });
function totals() {
  const inputs = [...$('totals').querySelectorAll('input')];
  const [n,b,a,r] = inputs.map(i=>i.valueAsNumber);
  const ok = inputs.every(i=>i.validity.valid) && b <= n && a <= n && (!inputs[3].value || r >= n);
  $('report').disabled = !ok;
  if (!ok) { $('difference').textContent = 'Use whole numbers. Correct responses cannot exceed the number who took both checks. Started must be at least that number.'; return; }
  const pct = x => (100*x/n).toFixed(1);
  $('difference').textContent = `First ${pct(b)}% · Exit ${pct(a)}% · Difference ${a>b?'+':''}${pct(a-b)} percentage points.${r?' Completion '+(100*n/r).toFixed(1)+'%.':''}`;
  csv = 'activity,started,paired,first_correct,exit_correct,first_percent,exit_percent,delta_pp\n'+[pick.value,r||'',n,b,a,pct(b),pct(a),pct(a-b)].join(',')+'\n';
}
pick.onchange = () => {
  q.value = '';
  $('totals').querySelectorAll('input').forEach(i=>{i.value='';});
  $('difference').textContent = 'Enter class totals for the new experiment.';
  $('report').disabled = true;
  refresh();
};
$('totals').addEventListener('input',totals);
$('report').onclick = () => download('Knovay-class-summary.csv',csv,'text/csv');
refresh();
