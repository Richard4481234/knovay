import { createLabStore, lessonProgress } from '../learn/labstore.js';
import { browserStorage } from '../learn/progress.js';

const lab='calculo-ode';
const list=document.querySelector('.la-path');
if(list){
  const summary=document.createElement('section');
  summary.className='ode-path';
  summary.setAttribute('aria-label','Your differential equations progress');
  const title=document.createElement('h2'),copy=document.createElement('p'),progress=document.createElement('progress');
  title.textContent='Your experiments';
  const quick=document.createElement('nav');
  quick.setAttribute('aria-label','Guided activities and phase portrait');
  const steps=[...list.querySelectorAll('.la-step')];
  const lessons=[...document.querySelectorAll('.la-lessons a[data-lesson]')];
  const capstone=steps.at(-1).querySelector('.la-step-go a');
  for(const anchor of [capstone,...lessons]){
    const a=anchor.cloneNode(true);a.removeAttribute('data-lesson');
    if(anchor===capstone)a.textContent='Open phase portraits →';
    quick.append(a);
  }
  summary.append(title,progress,copy,quick);
  list.closest('.kv-wrap').prepend(summary);
  function refresh(){
    const {storage,persistent}=browserStorage();
    const labStore=createLabStore(lab,storage), store=lessonProgress(lab,storage);
    let viewed=0,passed=0;
    function badge(node,text){
      node.querySelector('.ode-done')?.remove();
      if(!text)return;
      const tag=document.createElement('span');tag.className='ode-done';tag.textContent=' · '+text;
      node.append(tag);
    }
    for(const s of steps){
      const slug=s.dataset.slug||s.querySelector('.la-step-go a').getAttribute('href').split('/').filter(Boolean).at(-1);
      const item=labStore.state(slug);
      if(item.visited)viewed++;
      badge(s.querySelector('h3'),Object.keys(item.done).length?'Investigation done':item.visited?'Visited':'');
    }
    for(const link of lessons){
      const l=store.lesson(link.dataset.lesson), ok=l?.mastery?.passed;
      if(ok)passed++;
      badge(link.parentElement,ok?'Mastery passed':l?.stage?'In progress':'');
    }
    const label=viewed+' of '+steps.length+' explorers visited · '+passed+' of '+lessons.length+' activities mastered';
    progress.max=steps.length+lessons.length;progress.value=passed+viewed;progress.setAttribute('aria-label',label);
    copy.textContent=label+(persistent?'':' · Progress cannot persist in this browser.');
  }
  refresh();window.addEventListener('pageshow',refresh);window.addEventListener('storage',refresh);
}
