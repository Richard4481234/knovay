import { val } from './dynamics-guide.js';

export const cases=[
  ['Stable spiral',-.32,-1.6,1.6,-.32,3.5,.6],
  ['Saddle',1,0,0,-1,.35,3],
  ['Center',0,-1,1,0,3,0],
  ['Unstable spiral',.35,-2,2,.35,.5,.5],
  ['Stable node',-2,1,0,-.5,-3,3],
  ['Unstable node',1,1,0,2,.5,-.2],
  ['Repeated root · star',-1,0,0,-1,3.5,2],
  ['Repeated root · defective',-1,4,0,-1,-2,2.5],
  ['Attracting line',0,1,0,-1,1,2],
  ['Repelling line',0,0,0,1,-1,.25],
  ['Zero roots · shear',0,1,0,0,-3,1],
  ['Zero matrix',0,0,0,0,2,2],
  ['Damped oscillator',0,1,-1,-.8,3,0],
  ['Transient growth',-1,6,0,-1,0,1.5]
];
export const goal={id:'center-sink',title:'Turn a center into a sink',
  prompt:'Choose Center. Keep the two off-diagonal entries fixed. Make both diagonal entries the same negative number. Compare the shape of the orbit and the real part of each eigenvalue.',
  when:({d})=>d.A[0][1]===-1&&d.A[1][0]===1&&d.A[0][0]<0&&d.A[0][0]===d.A[1][1]&&!d.fixed};
export const pair=p=>'('+p.map(val).join(', ')+')';
const exactPair=p=>'('+p.join(', ')+')';
export function spectralText(d){
  return d.roots.map(r=>r.label).join(', ')+(d.kind==='repeated'?'  (double)':'');
}
export function phaseWords(d){
  const [[a,b],[c,h]]=d.A;
  let stability, fixed, eigen;
  if(d.stability==='sink')stability='Both eigenvalues have negative real part. Every initial state tends to the origin. Some trajectories can grow temporarily before they decay.';
  else if(d.stability==='neutral')stability=d.rank===2?'Small perturbations stay small. The closed orbits persist, so a nonzero state never settles at the origin.':
    'Small perturbations stay small. Arbitrarily close equilibria remain where they start, so the origin cannot attract every nearby state.';
  else stability=d.type==='Nilpotent shear'?'A double zero eigenvalue has only one independent eigenvector. A displacement off the equilibrium line produces unbounded linear drift.':
    'A positive real part lets arbitrarily small perturbations leave a neighborhood of the origin. One specially chosen trajectory can hide this instability.';
  if(d.rank===0)fixed='Every point is stationary. Both derivatives vanish on the entire plane.';
  else if(d.rank===1)fixed='Every point on the gold line is stationary. It also marks the zero eigenvalue’s direction and each line-shaped nullcline. '+(d.stability==='neutral'?'Trajectories approach that line, usually at a point different from the origin.':'');
  else fixed='Only the origin is stationary. The two nullclines meet there.';
  const zeros=d.nullclines.map((line,i)=>(i?'y′':'x′')+' vanishes '+(line?'where '+linear(...d.A[i])+' = 0.':'everywhere.')).join(' ');
  if(d.scalar)eigen='Every real direction is invariant. The vectors (1, 0) and (0, 1) form a basis. Drawing all invariant lines would cover the plane.';
  else if(d.kind==='complex')eigen='There is no real eigenvector. For each complex root λ a complex eigenvector is ('+b+', λ − ('+a+')). Motion winds '+(c>0?'counterclockwise.':'clockwise.');
  else eigen=d.dirs.map(u=>'λ = '+d.roots[u.root].label+' has direction '+(u.exact?exactPair(u.exact):'approximately '+pair(u.vector))+'.').join(' ')+(d.defective?' The repeated root has only one independent eigenvector.':'');
  const formula=d.kind==='complex'?'exp(αt)[cos(βt)I + sin(βt)B/β]':d.kind==='distinct'?'exp(αt)[cosh(βt)I + sinh(βt)B/β]':'exp(αt)[I + tB]';
  return [['Stability of the origin',stability],['Directions that stay on a line',eigen],
    ['Equilibria and nullclines',fixed+' '+zeros],
    ['Matrix exponential','Write B = A − αI with α = tr(A)/2 = '+val(d.alpha)+'. '+(d.omega?'Set β = √|Δ|/2 ≈ '+val(d.omega)+'. ':'Here B² = 0. ')+'Then exp(tA) = '+formula+'. Multiply it by the initial column to get the state at time t.']];
}
export function linear(a,b){
  const term=(n,x)=>n===0?'':(Math.abs(n)===1?'':Math.abs(n))+x;
  return ((a<0?'−':'')+term(a,'x')+(b?(a?(b<0?' − ':' + '):b<0?'−':'')+term(b,'y'):''))||'0';
}
