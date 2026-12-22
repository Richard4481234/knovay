import { fmt } from './equations.js';
import { NAMES } from './methods.js';

export const presets={
  e4:[
    {label:'Exponential decay',model:'decay',lambda:-3,y0:1,h:.5},
    {label:'Unstable steps',model:'decay',lambda:-5,y0:1,h:.5},
    {label:'Fast decay with forcing',model:'stiff',lambda:-20,y0:1,h:.125},
    {label:'Exponential growth',model:'growth',lambda:.8,y0:1,h:.5},
    {label:'Logistic growth',model:'logistic',y0:.3,h:.5},
    {label:'Finite escape',model:'pole',y0:.4,h:.25}
  ],
  e5:[
    {label:'Damped spring',m:1,c:.5,k:9,F:0,w:3,x0:1,v0:0},
    {label:'Critical damping',m:1,c:6,k:9,F:0,w:3,x0:1,v0:0},
    {label:'Overdamped spring',m:1,c:10,k:9,F:0,w:3,x0:1,v0:0},
    {label:'Ideal spring',m:1,c:0,k:9,F:0,w:3,x0:1,v0:0},
    {label:'Forced oscillation',m:1,c:.8,k:25,F:2,w:4,x0:0,v0:0},
    {label:'Resonance',m:1,c:0,k:9,F:2,w:3,x0:0,v0:0},
    {label:'Near resonance · beats',m:1,c:0,k:9,F:2,w:3.6,x0:0,v0:0},
    {label:'General homogeneous equation',general:true,m:1,c:-.4,k:4,x0:1,v0:0}
  ]
};
export const challenges={
  e4:{id:'stable',title:'Rescue an unstable approximation',
    prompt:'Choose Unstable steps. Keep λ = −5 and halve h until all three methods damp errors. Compare the final errors. Does stability make them equally accurate?',
    when:({d})=>d.model==='decay'&&d.gains[0].gain===1+(-5)*d.h && d.rows[0].y===1 && d.gains.every(g=>g.regime==='decay')},
  e5:{id:'damp',title:'Tame a resonant spring',
    prompt:'Choose Resonance. Keep the same mass, spring and drive. Increase damping from zero. Watch the velocity and compare the long-term response with the growing oscillation.',
    when:({d})=>!d.general && d.m===1 && d.k===9 && d.F===2 && d.w===3 && d.c>0 && d.x0===0 && d.v0===0}
};
export const val=n=>n===null||!Number.isFinite(n)?'—':n===0?'0':Math.abs(n)<1e-4||Math.abs(n)>=1e4?n.toExponential(3):String(Number(n.toPrecision(5)));
const root=r=>r.im?`${val(r.re)} ${r.im<0?'−':'+'} ${val(Math.abs(r.im))}i`:val(r.re);
const term=(z,v)=>`${z<0?'−':'+'} ${Math.abs(z)}${v}`;
export function motionWords(d){
  const y=d.general?'y':'x', freq=d.tuned?'ω₀':d.w;
  const eq=`${d.m===1?'':d.m}${y}″ ${term(d.c,y+'′')} ${term(d.k,y)} = ${d.F?d.F+' cos('+freq+'t)':'0'}`;
  const basis={distinct:'A exp(r₁t) + B exp(r₂t)', repeated:'(A + Bt) exp(rt)',
    complex:'exp(αt) [A cos(βt) + B sin(βt)]'}[d.kind];
  const family={distinct:'Distinct real roots',repeated:'Repeated root',complex:'Complex conjugates'}[d.kind];
  const regime=d.general?family:d.resonant?'Undamped resonance':d.c===0?'Undamped':d.kind==='complex'?'Underdamped':
    d.kind==='repeated'?'Critical damping':'Overdamped';
  const roots=d.kind==='repeated'?root(d.roots[0])+' (double)':d.roots.map(root).join('  and  ');
  const blocks=[['Characteristic equation',`${d.m}r² ${term(d.c,'r')} ${term(d.k,'')} = 0. The discriminant is ${d.discriminant}. ${family} give the homogeneous basis ${basis}.`],
    ['Starting state',`${y}(0) = ${d.x0} and ${y}′(0) = ${d.v0}. ${d.F?'The forced response and the homogeneous correction together satisfy both conditions.':'These two values determine A and B.'} The two graphs have independent vertical scales.`]];
  if(d.general){
    blocks.push(['Free response','The coefficients can have either sign after the leading term. A positive real part allows an exponentially growing mode. The double zero root gives a straight line.']);
  } else {
    blocks.push(['Natural motion',`Natural angular frequency ω₀ ≈ ${val(d.natural)} rad/s. Damping ratio ζ ≈ ${val(d.zeta)}. ${d.kind==='complex'?`The free oscillation has angular frequency ${val(d.beta)} rad/s.`:'The free return has no oscillatory factor.'} The spring drawing scales to the displayed motion.`]);
    if(d.resonant) blocks.push(['Why the envelope grows',`The drive matches ω₀ with no damping. The forcing adds [F₀/(2mω₀)] t sin(ω₀t). Its envelope grows at ${val(d.F/(2*d.m*d.w))} m/s. No finite steady amplitude exists.`]);
    else if(d.F && d.c===0)blocks.push(['Two frequencies','Without damping, the initial oscillation persists alongside the drive. Nearby frequencies create beats. Only exact frequency matching produces the linearly growing resonant term.']);
    else if(d.F)blocks.push(['Forced response',`The eventual amplitude is ${val(d.particular)} m. ${d.peak?`It peaks at drive frequency ${val(d.peak)} rad/s. The peak lies below ω₀.`:'The largest displacement response occurs at zero drive frequency.'} Positive damping limits the response even at ω₀. The gold arrow shows the applied force.`]);
    else blocks.push(['Add a force','Set the force amplitude above zero to drive the mass. Try matching Ω to ω₀ first without damping, then with damping.']);
  }
  return {eq,regime,roots,blocks};
}
export function numericalWords(d){
  const blocks=[
    ['One step or many?', 'The local error starts each step at the exact previous value. The global error uses the actual sequence from t = 0. Both are absolute differences at the selected time. No step has been taken at t = 0.'],
    ['Three methods','Euler uses the starting slope. Improved Euler (Heun) averages it with the predicted endpoint slope. RK4 combines four slopes with weights 1, 2, 2, 1 divided by 6.'],
    ['Reference solution',`y(t) = ${d.formula}. Values use floating-point arithmetic. Lines join the computed nodes. A displayed zero can also reflect roundoff.`],
    ['Refining the grid','For a smooth solution on a fixed interval in a stable range, global errors typically scale as h, h² and h⁴. Halving h in one example cannot guarantee accuracy or convergence for every equation.']
  ];
  if(d.gains)blocks.unshift(['Stability of the decay mode',`For z = hλ, one step multiplies a perturbation by R(z). It decays for |R| < 1, persists for |R| = 1 and grows for |R| > 1. A negative multiplier alternates signs. ${d.model==='stiff'?'Here the exact forced response can stay smooth even when a numerical perturbation grows.':'Stability describes this mode. It does not bound the error at a given time.'}`]);
  if(d.model==='growth')blocks.unshift(['Physical growth','The reference itself grows. Amplification of a positive-rate solution alone cannot diagnose numerical instability. Compare the errors against the reference.']);
  if(d.pole!==null)blocks.unshift(['Connected interval',`The solution has a pole at t ≈ ${fmt(d.pole)}. The comparison ends before this pole even if the numerical recurrence would give a finite value beyond it.`]);
  const stopped=d.stop.flatMap((at,k)=>at===null?[]:[NAMES[k]+' at t = '+at]);
  if(stopped.length)blocks.unshift(['Numerical limit',`${stopped.join(', ')}. These values exceeded the magnitude limit 10⁸ or became nonfinite. Global results stop there. Local steps can still start from the reference.`]);
  return blocks;
}

// Physica accepts m, c, k and fd via its existing setup control names.
// Use its native limits and state the exact settings sent to the other lab.
export function physica(d) {
  const base='https://physica.knovay.com/driven_oscillator_simulator.html';
  if(d.general)return null;
  const setup={m:d.m,k:d.k,c:d.c,fd:Math.round(d.w/(2*Math.PI)*100)/100};
  const compatible=Number.isInteger(d.m*10)&&Number.isInteger(d.c*10)&&Number.isInteger(d.k)
    && d.c>=.2 && d.c<=5 && d.k>=5 && setup.fd>=.1 && setup.fd<=2;
  return {href:compatible?base+'?setup='+encodeURIComponent(JSON.stringify(setup)):base, compatible,
    text:(compatible?`Transfer m = ${d.m} kg, k = ${d.k} N/m, c = ${d.c} N·s/m and Ω/(2π) ≈ ${setup.fd} Hz. `:
    'These parameters fall outside the other lab’s controls. The link opens its defaults. ')+
    'Physica uses a 2 N drive, its own starting state and a frequency rounded to 0.01 Hz.'};
}
