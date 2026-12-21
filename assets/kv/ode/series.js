// Coefficients of y(a+z) by matching equal powers. Keep Q values until plotting.
import { Q } from '../la/rational.js';
import { rk4Step } from '../calc/fieldline.js';
import { bounded } from './methods.js';

const q=n=>Q.parse(String(n)), zero=Q.ZERO, one=Q.ONE;
const subscript=n=>String(n).replace(/\d/g,i=>'₀₁₂₃₄₅₆₇₈₉'[i]);
const superscript=n=>String(n).replace(/\d/g,i=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[i]);
const index=n=>'c'+subscript(n);
const sq=n=>n.mul(n);
const product=(...xs)=>xs.reduce((v,x)=>v.mul(x),one);

export const SERIES={
  wave:{eq:'y″ + y = 0',rec:'(n+2)(n+1)cₙ₊₂ = −cₙ',span:4},
  geometric:{eq:'(1 − x)y′ = y',first:true,rec:'(1 − a)cₙ₊₁ = cₙ',span:2},
  bell:{eq:'(1 + x²)y′ + 2xy = 0',first:true,rec:'(1 + a²)cₙ₊₁ = −2a cₙ − cₙ₋₁',span:2},
  airy:{eq:'y″ = xy',rec:'(n+2)(n+1)cₙ₊₂ = a cₙ + cₙ₋₁',span:3},
  legendre:{eq:'(1 − x²)y″ − 2xy′ + 6y = 0',span:1.5,
    rec:'(1 − a²)(n+2)(n+1)cₙ₊₂ = 2a(n+1)²cₙ₊₁ + [n(n+1) − 6]cₙ'},
  exponential:{eq:'y′ = y',first:true,rec:'(n+1)cₙ₊₁ = cₙ',span:3},
  forced:{eq:'y″ + y = x²',rec:'(n+2)(n+1)cₙ₊₂ = fₙ − cₙ',span:4}
};

// Only analytic information enters the radius decision. Truncation order never enters.
function convergence(model,a,b,v){
  if(model==='geometric'&&!b.isZero())return {kind:'finite',radius:one.sub(a).abs().toNumber(),reason:'pole'};
  if(model==='bell'&&!b.isZero())return {kind:'finite',radius:Math.hypot(1,a.toNumber()),reason:'complex'};
  if(model==='legendre') {
    // The solution is proportional to P₂ iff its initial Wronskian with P₂ vanishes.
    const parallel=sq(a).mul(3).sub(1).mul(v).eq(product(6,a,b));
    if(!parallel)return {kind:'unresolved',radius:Math.abs(1-Math.abs(a.toNumber())),reason:'regular'};
    return {kind:'entire',radius:null,reason:'polynomial'};
  }
  return {kind:'entire',radius:null,reason:['bell','geometric'].includes(model)?'zero':'analytic'};
}

function coefficient(model,n,a,c) {
  const u=c[n], prev=c[n-1]??zero, den=(n+1)*(n+2);
  switch(model){
    case 'geometric':return u.div(one.sub(a));
    case 'bell':return product(-2,a,u).sub(prev).div(one.add(sq(a)));
    case 'exponential':return u.div(n+1);
    case 'wave':return u.neg().div(den);
    case 'airy':return a.mul(u).add(prev).div(den);
    case 'forced':return ([sq(a),a.mul(2),one][n]??zero).sub(u).div(den);
    case 'legendre':return product(2,a,(n+1)**2,c[n+1]).add(u.mul(n*(n+1)-6)).div(one.sub(sq(a)).mul(den));
  }
}

function reference(model,a,b,v){
  switch(model){
    case 'exponential':return x=>b*Math.exp(x-a);
    case 'wave':return x=>b*Math.cos(x-a)+v*Math.sin(x-a);
    case 'geometric':return x=>(1-x)*(1-a)>0 ? b*(1-a)/(1-x) : null;
    case 'bell':return x=>b*(1+a*a)/(1+x*x);
    case 'forced':return x=>x*x-2+(b-a*a+2)*Math.cos(x-a)+(v-2*a)*Math.sin(x-a);
    case 'legendre':{
      const p=x=>(3*x*x-1)/2, h=x=>Math.log(Math.abs((1+x)/(1-x)))/2;
      const g=x=>p(x)*h(x)-1.5*x, D=1-a*a;
      const A=b*(3*a*D*h(a)+p(a)-1.5*D)-v*g(a)*D, B=D*(v*p(a)-3*a*b);
      return x=>(1-x)*(1-a)>0 && (1+x)*(1+a)>0 ? A*p(x)+B*g(x) : null;
    }
  }
}

// A separate integration from the center in both directions supplies the Airy
// comparison. The third state is y′. No series coefficients enter this pass.
function* airyReference(a,b,v,dx,count) {
  const values=[b], field=([x,y,w])=>({dir:[1,w,x*y]});
  for(const sign of [1,-1]){
    let state=[a,b,v];
    for(let i=1;i<=count;i++){
      for(let j=0;j<8;j++)state=rk4Step(field,state,sign*dx/8);
      values[i*sign]=state[1];
      if(i%24===0)yield;
    }
  }
  return values;
}
function polynomial(c){
  let result='';
  for(let i=0;i<c.length;i++){
    const y=c[i];
    if(y.isZero())continue;
    result+=y.sign()<0?(result?' − ':'−'):(result?' + ':'');
    if(i===0||!y.abs().isOne())result+=y.abs().toString();
    if(i)result+=(y.isInteger()?'':'·')+'z'+(i>1?superscript(i):'');
  }
  return result||'0';
}
export function* series({model,center,y0,v0,degree}){
  if(!Object.hasOwn(SERIES,model))throw Error('Choose a supported series equation.');
  const {eq,rec,span,first}=SERIES[model];
  bounded(center,-2,2,'Center');
  if(!Number.isInteger(center*4))throw Error('Choose a center in steps of 0.25.');
  bounded(y0,-5,5,'Initial value');
  if(!first)bounded(v0,-5,5,'Initial slope');
  if(!Number.isInteger(degree)||degree<1||degree>24)throw Error('Choose a truncation order from 1 to 24.');
  const a=q(center), b=q(y0), v=first?zero:q(v0);
  if((model==='geometric'&&a.eq(1))||(model==='legendre'&&sq(a).eq(1)))
    throw Error('This center is singular. The leading coefficient vanishes here. Choose an ordinary point.');
  const c=first?[b]:[b,v], order=c.length;
  for(let n=0;c.length<=degree;n++)c.push(coefficient(model,n,a,c));
  const conv=convergence(model,a,b,v), ref=reference(model,center,y0,v0);
  const count=240, dx=span/count, rows=[], values=c.map(x=>x.toNumber());
  const airy=ref?null:yield* airyReference(center,y0,v0,dx,count);
  for(let i=-count;i<=count;i++){
    const z=i*span/count, x=center+z;
    let sum=0;
    for(let j=degree;j>=0;j--)sum=sum*z+values[j];
    const y=ref?ref(x):airy[i];
    rows.push({x,sum,y,error:y===null?null:Math.abs(sum-y)});
    if(i%60===0)yield;
  }
  const terms=c.map((x,i)=>({name:index(i),exact:x.toInput(),value:x.toNumber()}));
  return {mode:'e6',model,eq,rec,first:!!first,order,center,y0,v0:first?null:v0,degree,span,
    conv,terms,formula:polynomial(c),rows,reference:ref?'Analytic solution':'RK4 reference',
    singular:model==='legendre'?[-1,1]:model==='geometric'?[1]:[]};
}
