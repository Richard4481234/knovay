// Differential equations lesson entry point. Preserve the common lesson runtime, assessments,
// keyboard navigation and storage. Only these activities use prerequisite gates.
window.__klNoAutostart=true;
const {start}=await import('../learn/runtime.js?v=c40cc98377');
const comparisons={
  odegrowth:['start','rate','Use the same starting population and two different growth rates.'],
  odesteps:['rate','step','Keep k fixed and record two different step sizes.'],
  oderecovery:['initial','damping','Keep the release position fixed and record two different damping settings.']
};
function recordReady(lesson,rows){
  const [control,variable]=comparisons[lesson.sim];
  const valid=rows.filter(row=>Number.isFinite(row[control]) && Number.isFinite(row[variable]));
  return valid.some((a,i)=>valid.slice(0,i).some(b=>a[control]===b[control]&&a[variable]!==b[variable]));
}
function predicted(lesson,p){
  return lesson.stages[1].blocks.every(b=>b.type!=='predict'||p?.predictions?.[b.id]!=null);
}
const api=await start({recordReady,readable:(lesson,id,p)=>
  lesson.stages.slice(0,2).some(s=>s.id===id)||predicted(lesson,p)});
if(api){
  const {lesson,progress}=api;
  const stages=lesson.stages;
  const gates=stages.slice(2).map(s=>{
    const node=document.querySelector('[data-stage="'+s.id+'"]');
    const message=document.createElement('div');
    message.className='ode-gate';message.setAttribute('role','status');
    node.querySelector('h2').after(message);
    return {s,node,message};
  });
  // Check the current table, even after a recorded trial has been deleted.
  const tip=comparisons[lesson.sim][2];
  const comparison=document.createElement('p');
  comparison.className='ode-gate';comparison.setAttribute('role','status');
  document.querySelector('.kl-record').after(comparison);
  function sync(){
    const p=progress.lesson(lesson.id)||{};
    const unlocked=predicted(lesson,p);
    const rows=p.records?.trials||[];
    const matched=recordReady(lesson,rows);
    const invalid=[];
    if(!unlocked)invalid.push('explain');
    if(!matched)invalid.push('experiment');
    if(invalid.length)progress.clearCompletion(lesson.id,invalid,matched?[]:['evidence']);
    comparison.hidden=rows.length<2||matched;
    comparison.textContent=comparison.hidden?'':'A fair comparison needs a matching pair. '+tip;
    const incomplete=stages.find(s=>s.blocks.some(b=>{
      if(b.type==='task')return !p.activities?.[b.id];
      if(b.type==='question')return !p.activities?.['q-'+b.question.id];
      if(b.type==='record')return !matched||rows.length<b.min;
      return false;
    }));
    for(const {s,node,message} of gates){
      const required=!unlocked?stages[1]:s.kind==='mastery'?incomplete:null;
      node.classList.toggle('ode-locked',!!required);
      message.hidden=!required;
      if(required){
        const a=document.createElement('a');a.dataset.go=required.id;a.href='#'+required.id;
        a.textContent=required.title;
        message.replaceChildren(!unlocked?'Save both predictions before testing them. ':'Finish the measurements, experiments and practice before mastery. ',a);
      }
    }
  }
  progress.onChange(sync);sync();
  window.__kl=api;
}
