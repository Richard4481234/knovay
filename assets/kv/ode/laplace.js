// One-sided Laplace transform. All computed values sent to the UI are plain
// data. Recognition, the rational identity and finite quadrature are separate.
import { Q } from '../la/rational.js';
import * as S from '../calc/sym.js';
import { quad } from '../calc/quad.js';
import { bounded } from './methods.js';
import { atom, collect, describePair, expressions, forward, fromTime, inverse, verifyImage } from './transform-rules.js';

const {num,add,sub,mul,int,div,pow,pretty}=S;
const q=n=>Q.parse(String(n)), O=Q.ZERO;
const s=S.variable('s');
const square=x=>pow(x,int(2));
const initial=expr=>S.subst(expr,{t:int(0)});
function ivp({op,y0,v0,k,w,force}){
  const first=op==='relax';
  const b=q(bounded(y0,-5,5,'Initial value')), r=q(bounded(k,0,4,first?'Rate':'Damping rate'));
  const v=first?O:q(bounded(v0,-5,5,'Initial slope'));
  const f=first?q(bounded(force,-5,5,'Input')):O;
  const freq=first?O:q(bounded(w,0,6,'Angular frequency'));
  const z=add(s,num(r));
  const shift=first?r:r.mul(2), stiffness=first?O:r.mul(r).add(freq.mul(freq));
  let image,items,algebra,eq;
  if(first){
    // (s+k)Y = b + F/s. k=0 gives a repeated pole at the origin.
    const rhs=add(num(b),div(num(f),s));
    image=div(rhs,z);
    eq='y′ + '+r+'y = '+f;
    algebra='('+pretty(z)+')Y = '+pretty(rhs);
    items=r.isZero()?[atom(b),atom(f,O,'power',1)]:[atom(f.div(r)),atom(b.sub(f.div(r)),r.neg())];
  }else{
    // y″ + 2r y′ + (r²+w²)y = 0. Complete the square before inverting.
    const den=add(square(z),num(freq.mul(freq)));
    const rhs=add(mul(num(b),s),num(v.add(shift.mul(b))));
    image=div(rhs,den);
    eq='y″ + '+shift+'y′ + '+stiffness+'y = 0';
    algebra='['+pretty(den)+']Y = '+pretty(rhs);
    const m=v.add(r.mul(b));
    items=freq.isZero()?[atom(b,r.neg()),atom(m,r.neg(),'power',1)]:
      [atom(b,r.neg(),'cos',0,freq),atom(m.div(freq),r.neg(),'sin',0,freq)];
  }
  items=collect(items);
  verifyImage(image,items);
  const time=expressions(items).time;
  const T={expr:time,conditions:[],variables:['t']}, D=S.derivative(T,'t');
  const residual=first?sub(add(D.expr,mul(num(r),time)),num(f)):
    add(S.derivative(D,'t').expr,mul(num(shift),D.expr),mul(num(stiffness),time));
  const matches=(x,value)=>x.t==='n'&&x.q.eq(value);
  if(!matches(initial(time),b)||(!first&&!matches(initial(D.expr),v))||fromTime(residual).length)
    throw Error('Unresolved. The solution could not be verified against the equation and initial data.');
  return {items,eq,algebra,image:pretty(image),verified:true,
    starts:'y(0) = '+b+(first?'':', y′(0) = '+v)};
}

function evaluateAt(items,sigma,delay){
  const s=q(sigma);
  let result=O;
  for(const {c,a,n,kind,w} of items){
    const u=s.sub(a);
    if(kind==='power'){
      let p=c;
      for(let i=2;i<=n;i++)p=p.mul(i);
      result=result.add(p.div(u.pow(n+1)));
    }else{
      result=result.add(c.mul(kind==='cos'?u:w).div(u.mul(u).add(w.mul(w))));
    }
  }
  return result.toNumber()*Math.exp(-delay*sigma);
}
const evaluateTime=items=>{
  const modes=items.map(({c,a,n,w,kind})=>[c.toNumber(),a.toNumber(),n,w.toNumber(),kind]);
  return t=>modes.reduce((y,[c,a,n,w,kind])=>y+c*Math.exp(a*t)*
    (kind==='power'?t**n:kind==='sin'?Math.sin(w*t):Math.cos(w*t)),0);
};
export function* laplace(job){
  const {source,op,sigma}=job;
  bounded(sigma,-2,6,'Real s');
  // Reset the shared symbolic operation budget for each new problem.
  const valid=['forward','first','second','inverse','relax','damped'];
  if(!valid.includes(op))throw Error('Choose a supported transform operation.');
  const index=valid.indexOf(op);
  let delay=0, result;
  if(index<=2){
    delay=bounded(job.delay,0,4,'Delay');
    if(!Number.isInteger(delay*4))throw Error('Set the delay in steps of 0.25.');
    result=forward(source,index);
  }else if(op==='inverse'){
    result=inverse(source);
    delay=result.delay;
  }else{
    S.fromText('0',['t']);
    result=ivp(job);
  }
  yield;
  const {items,...details}=result;
  const pair=describePair(items,delay);
  const edge=items.reduce((x,u)=>!x||u.a.cmp(x)>0?u.a:x,null);
  const validAtProbe=!edge||q(sigma).cmp(edge)>0;
  const value=validAtProbe?evaluateAt(items,sigma,delay):null;
  const fn=evaluateTime(items), f=t=>t<delay?0:fn(t-delay);
  const weighted=t=>Math.exp(-sigma*t)*f(t), rows=[];
  for(let i=0;i<=512;i++){
    const t=i/64;
    rows.push({t,y:f(t),weighted:weighted(t)});
    if(i%64===0)yield;
  }
  // Split at the Heaviside discontinuity. The omitted part is identically zero.
  const integral=quad(weighted,delay,8,{initial:8,maxEval:3000,tol:1e-9});
  const area=Number.isFinite(integral.value)?integral.value:null;
  return {mode:'e7',op,sigma,delay,...details,...pair,rows,area,value,validAtProbe,
    edge:edge?.toInput()??null,roc:edge?'Re(s) > '+edge:'All complex s'};
}
