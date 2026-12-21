import { val } from './dynamics-guide.js';

export const collections={
  e6:[
    {label:'Sine wave',model:'wave',degree:5,center:0,y0:0,v0:1},
    {label:'Geometric series · a real pole',model:'geometric',degree:6,center:0,y0:1},
    {label:'Hidden complex poles',model:'bell',degree:8,center:0,y0:1},
    {label:'Airy equation',model:'airy',degree:8,center:0,y0:1,v0:-1},
    {label:'Legendre equation · degree 2',model:'legendre',degree:8,center:0,y0:0,v0:1},
    {label:'Exponential growth',model:'exponential',degree:4,center:0,y0:1},
    {label:'Polynomial forcing',model:'forced',degree:6,center:0,y0:1,v0:0}
  ],
  e7:[
    {label:'Forward · sine wave',op:'forward',source:'sin(2*t)',sigma:.5,delay:0},
    {label:'Forward · linearity',op:'forward',source:'2*exp(-t)+t^2/2',sigma:1,delay:0},
    {label:'Forward · exponential shift',op:'forward',source:'exp(-t)*cos(3*t)',sigma:0,delay:0},
    {label:'Forward · delayed step',op:'forward',source:'1',sigma:.5,delay:2},
    {label:'First derivative',op:'first',source:'exp(-t)*cos(2*t)',sigma:.5,delay:0},
    {label:'Second derivative',op:'second',source:'sin(2*t)',sigma:.5,delay:0},
    {label:'Inverse · two simple poles',op:'inverse',source:'1/((s+1)*(s+2))',sigma:.5},
    {label:'Inverse · repeated pole',op:'inverse',source:'2/(s+1)^3',sigma:0},
    {label:'Inverse · delayed wave',op:'inverse',source:'exp(-2*s)/(s^2+4)',sigma:.5},
    {label:'Initial values · constant input',op:'relax',y0:0,k:1,force:2,sigma:.5},
    {label:'Initial values · damped motion',op:'damped',y0:1,v0:0,k:.3,w:2,sigma:.5}
  ]
};
export const missions={
  e6:{id:'series-accuracy', title:'Follow the sine wave farther',
    prompt:'Start with Sine wave. Inspect x = 3 at order 5, then raise the order to at least 11. Can you get the absolute difference below 0.001?',
    when:({d,row})=>d.model==='wave'&&d.center===0&&d.y0===0&&d.v0===1&&d.degree>=11&&row.x===3&&row.error<.001},
  e7:{id:'transform-edge', title:'Find the convergence boundary',
    prompt:'Start with the unshifted sine wave. Move s down to zero. Does the area over eight seconds tell you whether the infinite integral exists?',
    when:({d})=>d.op==='forward'&&d.original==='sin(2t)'&&!d.delay&&d.sigma===0&&!d.validAtProbe}
};
const reasons={
  pole:'The nonzero solution is a constant divided by 1 − x. Its pole at x = 1 fixes the radius at |1 − a|.',
  complex:'The solution is a nonzero constant divided by 1 + x². The nearest poles are i and −i, both at distance √(1 + a²) from a. The real curve stays smooth even outside this disk.',
  regular:'Ordinary-point theory guarantees convergence up to the nearer of −1 and 1. This check leaves the exact radius unresolved. It does not decide whether a singularity of the equation cancels in this solution.',
  polynomial:'These starting values give a multiple of (3x² − 1)/2. This polynomial extends through both singularities of the original equation.',
  zero:'These data give the zero polynomial. It extends across any excluded point even when the standard form of the equation is singular.',
  analytic:'The leading coefficient is constant and the other coefficients and forcing are polynomials. The solution is analytic throughout the complex plane.'
};
export function radiusLabel(d){
  const {kind,radius,reason}=d.conv;
  if(kind==='entire')return 'Radius R = ∞';
  if(kind==='unresolved')return 'R ≥ '+val(radius)+' · exact radius unresolved';
  if(reason==='complex'&&d.center!==0)return 'R = √(1 + a²) ≈ '+val(radius);
  return 'Radius R = '+val(radius);
}
export function seriesWords(d){
  const z=d.center===0?'x':'x − ('+d.center+')';
  const first='c₀ = '+d.terms[0].exact+(d.first?'':' and c₁ = '+d.terms[1].exact);
  const extra=d.model==='forced'?' For x² the forcing coefficients are f₀ = a², f₁ = 2a, f₂ = 1 and then zero.':'';
  const reference=d.model==='airy'?'A separate fourth-order Runge–Kutta calculation supplies the comparison curve. The difference also includes numerical integration error.':
    'The comparison uses a closed-form solution evaluated numerically. Near roundoff, the last digits of a difference can be unreliable.';
  return [
    ['Match powers of z','Write z = '+z+' and y = Σ cₙzⁿ. Use '+first+'. Substitute the series and match each power zⁿ, starting at n = 0. Take c₋₁ = 0.'+extra],
    ['Where the infinite series converges',reasons[d.conv.reason]+' A few coefficient ratios cannot establish a radius of convergence.'],
    ['Partial sum through order '+d.degree,'P(z) = '+d.formula],
    ['Reading the difference',reference+' The displayed coefficients are exact. The curves and their differences are numerical samples.']
  ];
}

export function transformWords(d){
  const blocks=[];
  if(d.verified){
    blocks.push(['Transform the equation',d.eq+' with '+d.starts+'. Use ℒ{y′} = sY − y(0)'+
      (d.op==='damped'?' and ℒ{y″} = s²Y − s y(0) − y′(0)':'')+'. This gives '+d.algebra+'.'],
    ['Solve and invert','Y(s) = '+d.image+'. Inverting gives y(t) = '+d.signal+'. Substitution into the differential equation and the starting values checks this solution.']);
  }else if(d.op==='inverse'){
    blocks.push(['Read the poles','The input is '+d.original+'. Split supported fractions or complete the square. A pole at a of order n + 1 gives a term proportional to tⁿ exp(at).'],
      ['Check the inverse','Transforming the recovered signal gives '+d.transform+'. The rational parts agree by exact cross multiplication. Removable holes use the continuous extension.']);
  }else if(d.rule){
    blocks.push(['Start with the original function','f(t) = '+d.original+' gives F(s) = '+d.baseImage+'.'],
    ['Include the starting values',d.rule+' Differentiate before applying any time delay. The graph shows the resulting signal g.']);
  }else{
    blocks.push(['Use linearity','Transform each term separately and add. A factor tⁿ transforms to n! / sⁿ⁺¹. Multiplying a signal by exp(at) replaces s by s − a in its transform.'],
      ['Sine and cosine','The transforms of sin(ωt) and cos(ωt) are ω/(s² + ω²) and s/(s² + ω²) for Re(s) > 0 when ω > 0.']);
  }
  if(d.delay)blocks.push(['Delay the signal','At t = '+d.delay+' the shifted signal turns on. H is the unit step, drawn with H(0) = 1. Multiply the original transform by exp(−'+d.delay+'s). A finite delay leaves the region of convergence unchanged.']);
  blocks.push(['Where the transform exists',d.edge===null?'All terms cancel. The transform is zero for every complex s.':
    'The rightmost remaining pole has real part '+d.edge+'. The one-sided integral converges for '+d.roc+'. The slider samples real values of s. Outside that region a rational expression can still give a number. The integral diverges.'],
    ['Finite area and infinite integral','The lower graph weights g(t) by exp(−st). Shading above the axis adds area and shading below subtracts it. Numerical quadrature stops at t = 8. The transform uses the integral to infinity, evaluated with the supported rules.']);
  return blocks;
}
