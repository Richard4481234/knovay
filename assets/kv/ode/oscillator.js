// E5. Constant coefficients are read as exact decimals for branch decisions.
// Continuous formulas below are evaluated in floating point at the requested time.
import { Q } from '../la/rational.js';
import { sqrtQ } from '../la/eig2.js';
import { repeatedMode } from './repeated.js';
import { bounded } from './methods.js';
const rational=z=>Q.parse(String(z));
const sinc=z=>Math.abs(z)<1e-4 ? 1-z*z/6+z**4/120 : Math.sin(z)/z;

export function oscillator(job) {
  const {m,c,k,x0,v0,general=false}=job;
  const tuned=!general && job.tuned===true;
  const F=general?0:job.F;
  bounded(m,.5,5,'Leading coefficient');
  bounded(c,general?-4:0,30,'First derivative coefficient');
  bounded(k,general?-10:.1,100,'Position coefficient');
  bounded(x0,-5,5,'Initial position');
  bounded(v0,-8,8,'Initial velocity');
  bounded(F,0,10,'Force amplitude');
  // Matching is an algebraic constraint. Never round an irrational natural
  // frequency to the nearest input tick before testing for resonance.
  const w=general?0:tuned?Math.sqrt(k/m):bounded(job.w,.1,12,'Drive frequency');
  const M=rational(m), C=rational(c), K=rational(k);
  const D=C.mul(C).sub(M.mul(K).mul(4));
  const delta=tuned?Q.of(0):K.sub(M.mul(rational(w)).mul(rational(w)));
  const alpha=-c/(2*m), beta=Math.sqrt(Math.abs(D.toNumber()))/(2*m);
  const natural=k>0?Math.sqrt(k/m):null;
  const zeta=k>0 ? c/(2*Math.sqrt(k*m)):null;
  const resonant=F>0 && c===0 && delta.isZero();
  let roots, kind, homogeneous;
  if(D.sign()>0){
    // Use the product of the roots for the root subject to cancellation.
    const discRoot=!F && sqrtQ(D).rational;
    const R=discRoot && C.neg().add(alpha<0?discRoot.neg():discRoot).div(M.mul(2));
    const S=R && K.div(M.mul(R));
    const r=R ? R.toNumber() : alpha+(alpha<0?-beta:beta), s=S ? S.toNumber() : (k/m)/r;
    roots=[{re:r,im:0},{re:s,im:0}]; kind='distinct';
    // Exact projection, including an exactly absent growing mode. A small
    // nonzero coefficient must still grow, so no tolerance is applied here.
    const U=rational(x0), V=rational(v0);
    const plus=R && V.sub(S.mul(U)).div(R.sub(S)).toNumber();
    const minus=R && R.mul(U).sub(V).div(R.sub(S)).toNumber();
    homogeneous=(u,v,t)=>{
      const a=(R?plus:(v-s*u)/(r-s))*Math.exp(r*t);
      const b=(R?minus:(r*u-v)/(r-s))*Math.exp(s*t);
      return [a+b,r*a+s*b];
    };
  } else if(D.isZero()) {
    kind='repeated'; roots=[{re:alpha,im:0},{re:alpha,im:0}];
    const root=C.neg().div(M.mul(2)),U=rational(x0),V=rational(v0);
    const linear=V.sub(root.mul(U));
    const exact=!F && repeatedMode(root,[U,V],[linear,root.mul(linear)]);
    homogeneous=(u,v,t)=>{
      if(exact)return exact(t);
      const e=Math.exp(alpha*t), b=v-alpha*u;
      return [(u+b*t)*e,(v+alpha*b*t)*e];
    };
  } else {
    kind='complex'; roots=[{re:alpha,im:beta},{re:alpha,im:-beta}];
    homogeneous=(u,v,t)=>{
      const e=Math.exp(alpha*t), cos=Math.cos(beta*t), sin=t*sinc(beta*t);
      return [e*(u*cos+(v-alpha*u)*sin),e*(v*cos+(alpha*v-k*u/m)*sin)];
    };
  }
  const detune=delta.toNumber(), den=detune**2+(c*w)**2;
  const particular=F && !resonant ? F/Math.hypot(detune,c*w) : null;
  const peak=F>0 && c>0 && C.mul(C).cmp(M.mul(K).mul(2))<0 ? Math.sqrt(k/m-c*c/(2*m*m)) : null;
  function state(t) {
    if(t===0)return [x0,v0];
    if(!F)return homogeneous(x0,v0,t);
    if(c===0){
      // The difference of two cosines divided by detuning has a removable
      // singularity. sinc gives its exact limiting branch at resonance.
      const avg=(natural+w)/2, diff=(natural-w)/2, scale=F/(m*(natural+w));
      const [x,v]=homogeneous(x0,v0,t), u=t*sinc(diff*t);
      return [x+scale*Math.sin(avg*t)*u,
        v+scale*(avg*Math.cos(avg*t)*u+Math.sin(avg*t)*Math.cos(diff*t))];
    }
    const A=F*detune/den, B=F*c*w/den;
    const [x,v]=homogeneous(x0-A,v0-B*w,t);
    const cs=Math.cos(w*t), sn=Math.sin(w*t);
    return [x+A*cs+B*sn,v+w*(B*cs-A*sn)];
  }
  return {state, m,c,k,F,w,x0,v0,general,tuned,kind,roots,alpha,beta,discriminant:D.toInput(),
    natural,zeta,peak,particular,resonant};
}

export function* traceMotion(job){
  const {state,...data}=oscillator(job);
  const rows=[], T=12;
  let maxX=0,maxV=0;
  for(let i=0;i<=960;i++){
    const t=i/80,[x,v]=state(t), drive=data.F*Math.cos(data.w*t);
    if(![x,v].every(Number.isFinite))throw Error('This trajectory exceeds the numerical range.');
    rows.push({t,x,v,drive});
    maxX=Math.max(maxX,Math.abs(x));
    maxV=Math.max(maxV,Math.abs(v));
    if(i%80===0)yield;
  }
  return {mode:'e5',...data,T,rows,maxX,maxV};
}
