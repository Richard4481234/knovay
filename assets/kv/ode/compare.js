// One-click entry to the three first-order comparisons. Keep the same seed
// when switching between forms, and check both proposed solutions afresh.
export function comparison(root,mode,choose,update) {
  const jump=document.createElement('button');
  jump.className='ode-jump';
  jump.type='button';
  jump.textContent={e1:'Try two solutions from one point',e2:'Compare two exponential solutions',e3:'Compare two punctured domains'}[mode];
  const panel=document.createElement('section');
  panel.hidden=true;
  panel.className='ode-pairing';
  const markup={
    e1:`<label>Waiting time <span class="ode-delay"></span>
      <input type="range" min="0" max="4" step="0.25" value="1" aria-label="Waiting time"></label>
      <p></p><button type="button" hidden>Return to the equilibrium</button>`,
    e2:`<h3>Which curve fits the start?</h3><p></p>
      <div class="ode-two"><button type="button" data-y="1">exp(x/2)</button>
      <button type="button" data-y="2">2*exp(x/2)</button></div>
      <small>Choose a formula to set its starting height. Both solve the equation.</small>`,
    e3:`<h3>Same missing point, different integrals</h3>
      <div class="ode-two"><button type="button">Radial · 0</button><button type="button">Vortex · 2π</button></div><p></p>`
  };
  panel.innerHTML=markup[mode];
  const plane=root.querySelector('.ode-graph');
  plane.before(jump); plane.after(panel);
  const controls=[...panel.querySelectorAll('button')], input=panel.querySelector('input');
  const answer=panel.querySelector('p');
  answer.setAttribute('role','status');
  const start=()=>{
    if(input) input.value='1';
    choose({e1:4,e2:1,e3:4}[mode],false);
  };
  jump.addEventListener('click',start);
  if (mode==='e1') {
    input.addEventListener('input',update);
    controls[0].onclick=start;
  } else if(mode==='e2') {
    for (const btn of controls) btn.onclick=()=>{
      root.querySelector('[name=Ay]').value=btn.dataset.y;
      root.querySelector('[name=candidate]').value='';
      update();
    };
  } else controls.forEach((btn,i)=>{btn.onclick=()=>choose(4+i,true);});
  return {
    delay:()=>input ? Number(input.value):1,
    clear(){answer.textContent=''; if(!input) panel.hidden=true;},
    render(d,j) {
      panel.hidden=!(d.wait||d.pair||d.hole);
      if(panel.hidden)return;
      if (d.wait) {
        const onAxis=j.a[1]===0;
        const departure=Math.round((j.a[0]+j.delay)*100)/100;
        panel.querySelector('.ode-delay').textContent=String(j.delay);
        input.disabled=!onAxis;
        controls[0].hidden=onAxis && departure<5;
        answer.textContent=!onAxis?'Put A on y = 0 to compare two solutions from the same point.' :
          `Both curves pass through (${j.a[0]}, 0). One stays at zero. The other leaves at x = ${departure} with zero slope.${departure>=5?' The departure is outside the visible interior.':''}`;
      } else if (d.pair) {
        answer.textContent=d.pair.map(r=>`${r.src} gives y(0) = ${r.y}. ${r.ode?'Equation satisfied.':'Equation unresolved.'} ${r.ic?'Initial value matches.':'Initial value differs.'}`).join(' ');
        controls.forEach((b,i)=>b.setAttribute('aria-pressed',String(d.pair[i].ic)));
      } else {
        controls.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(d.type==='vortex'))));
        answer.textContent=d.type==='vortex'?'On the gold loop the form is dt, so a full turn adds 2π. A single-valued potential must return to its original value.':
          'On the gold loop the form is zero. The explicit logarithmic potential is defined everywhere except the origin. Switch forms to keep this starting point.';
      }
    }
  };
}
