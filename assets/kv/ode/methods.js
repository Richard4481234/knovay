// E4. The fixed grid is in time. Local error is one exact-start step (unscaled).
import { rk4Step } from '../calc/fieldline.js';
import { Q } from '../la/rational.js';
import { fromText, compileFloat, pretty } from '../calc/sym.js';

export const GRIDS = [1/64,1/32,1/16,1/8,1/4,1/2,1];
export const NAMES = ['Euler','Heun','RK4'];
export const LIMIT = 1e8;
export function bounded(n,lo,hi,label) {
  if (!Number.isFinite(n) || n<lo || n>hi || Math.round(n*100)/100!==n)
    throw Error(`${label} must be between ${lo} and ${hi}, with up to two decimal places.`);
  return n;
}

export function advance(method,f,t,y,h) {
  if (method===2) {
    const out=rk4Step(([a,b])=>({dir:[1,f([a,b])]}),[t,y],h);
    return out?.[1] ?? NaN;
  }
  const slope=f([t,y]);
  if (method===0) return y+h*slope;
  return y+h*(slope+f([t+h,y+h*slope]))/2;
}

// Exact signs distinguish decay, neutral oscillation and amplification at |R| = 1.
export function stability(lambda,h) {
  const z=Q.parse(String(lambda)).mul(Q.parse(String(h)));
  const e=z.add(1), heun=e.add(z.mul(z).div(2));
  const rk=heun.add(z.mul(z).mul(z).mul(z.add(4)).div(24));
  return [e,heun,rk].map(r=>({
    gain:r.toNumber(),factor:r.toInput(), regime:r.abs().cmp(1)<0?'decay':r.abs().cmp(1)>0?'grow':'boundary'
  }));
}

export function logisticSolution(y0){
  return t=>y0===0?0:3/(1+(3/y0-1)*Math.exp(-t));
}

export function makeProblem({model,y0,lambda}) {
  bounded(y0,0,4,'Starting value');
  let src, ref, formula, pole=null;
  if (model==='decay' || model==='stiff' || model==='growth') {
    if (model==='growth') bounded(lambda,.01,2,'Growth rate');
    else bounded(lambda,-40,-.01,'Decay coefficient');
    const stiff=model==='stiff';
    src=stiff ? `${lambda}*(y-cos(t))-sin(t)` : `${lambda}*y`;
    ref=stiff ? t=>Math.cos(t)+(y0-1)*Math.exp(lambda*t) : t=>y0*Math.exp(lambda*t);
    formula=stiff ? `cos(t) + (${y0} − 1) exp(${lambda}t)` : `${y0} exp(${lambda}t)`;
  } else if (model==='logistic') {
    src='y*(1-y/3)';
    ref=logisticSolution(y0);
    formula=y0===0?'0':`3 / [1 + (3/${y0} − 1) exp(−t)]`;
  } else if (model==='pole') {
    src='y^2';
    if(y0!==0)pole=1/y0;
    ref=t=>pole!==null && t>=pole ? null : y0/(1-y0*t);
    formula=`${y0} / (1 − ${y0}t)`;
  } else throw Error('Choose an equation.');
  const rhs=fromText(src,['t','y']);
  return { ref, pole, formula, equation:'y′ = '+pretty(rhs.expr), f:compileFloat(rhs) };
}

export function* compareMethods(job) {
  const {h,y0,model,lambda}=job;
  if(!GRIDS.includes(h))throw Error('Choose an available step size.');
  const {f,ref,pole,equation,formula}=makeProblem(job);
  const T=4, N=T/h;
  const gains=model==='decay'||model==='stiff'?stability(lambda,h):null;
  const stop=[null,null,null], rows=[], exact=[];
  const state=NAMES.map(()=>y0);
  for(let i=0;i<=N;i++){
    const t=i*h, y=ref(t);
    if(y===null)break;
    const values=state.map((last,k)=>{
      if(!i)return {value:y0,local:null,global:0};
      const one=advance(k,f,t-h,ref(t-h),h);
      const local=Number.isFinite(one)?Math.abs(y-one):null;
      if(last!==null) {
        const next=advance(k,f,t-h,last,h);
        if(!Number.isFinite(next)||Math.abs(next)>LIMIT){
          state[k]=null;
          stop[k]=t;
        } else state[k]=next;
      }
      return {value:state[k],local,global:state[k]===null?null:Math.abs(y-state[k])};
    });
    rows.push({t,y,values});
    if(i%16===0)yield;
  }
  for(let i=0;i<=512;i++){
    const t=T*i/512, y=ref(t);
    if(y===null)break;
    exact.push([t,y]);
  }
  return {mode:'e4',model,T,N,h,rows,stop,gains,pole,equation,formula,exact};
}
