// Real 2 by 2 homogeneous systems. Keep Linearia's rational spectrum decisions
// separate from sampling the fundamental matrix for the drawing.
import { Q } from '../la/rational.js';
import { EXACT } from '../la/linalg.js';
import { eig2, symText } from '../la/eig2.js';
import { link } from '../la/share.js';
import { bounded } from './methods.js';
import { repeatedMode } from './repeated.js';

const q=x=>Q.parse(String(x));
const unit=v=>{const n=Math.hypot(...v);return v.map(x=>x/n);};
export const RATE=80, END=6;
export const stabilityNames={sink:'Asymptotically stable',neutral:'Lyapunov stable',unstable:'Unstable'};
function identify(A,e) {
  const det=e.D.sign(), trace=e.t.sign(), disc=e.disc.sign();
  const scalar=e.kind==='repeated'&&e.geo[0]===2;
  const defective=e.kind==='repeated'&&!scalar;
  const rank=det?2:A.flat().every(x=>x.isZero())?0:1;
  let type,stability;
  if(rank===0){type='Plane of equilibria';stability='neutral';}
  else if(rank===1){
    if(!trace){type='Nilpotent shear';stability='unstable';}
    else if(trace<0){type='Attracting line of equilibria';stability='neutral';}
    else{type='Repelling line of equilibria';stability='unstable';}
  }else if(det<0){type='Saddle';stability='unstable';}
  else if(disc<0&&!trace){type='Center';stability='neutral';}
  else{
    stability=trace<0?'sink':'unstable';
    const family=disc<0?'spiral':scalar?'star node':defective?'defective node':'node';
    type=(trace<0?'Stable ':'Unstable ')+family;
  }
  return {type,stability,rank,scalar,defective};
}

function directions(e){
  return e.spaces.flatMap((space,i)=>space.basis.map((v,j)=>{
    const exact=space.kind==='exact';
    const vector=unit(exact?v.map(c=>c.toNumber()):space.approx[j]);
    return {root:i,vector,exact:exact?v.map(c=>c.toInput()):null};
  }));
}
export function system({a,b,c,d}){
  const A=[[a,b],[c,d]].map(row=>row.map(n=>q(bounded(n,-6,6,'Matrix entries'))));
  const e=eig2(EXACT,A), info=identify(A,e);
  const roots=e.values.map(v=>({re:v.num,im:v.im||0,
    label:v.q?v.q.toString():symText(v.sym.p,v.sym.q,v.sym.f,v.sym)}));
  const directionsReal=directions(e);
  const nullclines=A.map(row=>row.every(x=>x.isZero())?null:unit([row[1].toNumber(),-row[0].toNumber()]));
  const alpha=e.t.div(2).toNumber(), omega=Math.sqrt(Math.abs(e.disc.toNumber()))/2;
  const stats={...info,A:[[a,b],[c,d]],trace:e.t.toInput(),det:e.D.toInput(),delta:e.disc.toInput(),
    roots,dirs:directionsReal,nullclines,alpha,omega,kind:e.kind};
  // Precompute each projection exactly when the roots are rational. In a saddle
  // this prevents a spurious expanding component along a contracting eigenline.
  function orbit(seed){
    const v=seed.map(q);
    const Av=A.map(row=>row[0].mul(v[0]).add(row[1].mul(v[1])));
    if(Av.every(x=>x.isZero()))return ()=>seed.slice();
    if(e.kind==='distinct'){
      const [r,l]=e.values, gap=r.num-l.num;
      const project=(low,high)=>Av.map((p,i)=>low.q ?
        p.sub(low.q.mul(v[i])).div(high.q.sub(low.q)).toNumber():
        (p.toNumber()-low.num*seed[i])/(high.num-low.num));
      const plus=project(l,r), minus=project(r,l);
      return time=>{
        if(Math.abs(time*gap)<.5){
          const scale=Math.exp(l.num*time), rel=Math.expm1(gap*time);
          return seed.map((x,i)=>scale*(x+rel*plus[i]));
        }
        const grow=Math.exp(r.num*time), shrink=Math.exp(l.num*time);
        return plus.map((x,i)=>x*grow+minus[i]*shrink);
      };
    }
    const root=e.t.div(2), linear=Av.map((p,i)=>p.sub(root.mul(v[i])));
    if(!omega)return repeatedMode(root,v,linear);
    const Bv=linear.map(p=>p.toNumber());
    return time=>{
      const C=Math.cos(omega*time), S=Math.sin(omega*time)/omega;
      const scale=Math.exp(alpha*time);
      return seed.map((x,i)=>scale*(C*x+S*Bv[i]));
    };
  }
  const first=orbit([1,0]), second=orbit([0,1]);
  function matrix(time){
    const x=first(time),y=second(time);
    return [[x[0],y[0]],[x[1],y[1]]];
  }
  return {stats,orbit,matrix,A};
}

export function connections(A,seed){
  const v=seed.map(q), zero=v.every(n=>n.isZero());
  return {eigen:link('/linear-algebra/eigenvalues-eigenvectors/',zero?{matrix:A}:{matrix:A,v}),
    transform:link('/linear-algebra/matrix-transformations/',{matrix:A,v}),zero};
}

// The animation uses physical time. The small arrows show direction only.
export function* phasePortrait(job){
  const seed=[bounded(job.x0,-5,5,'Initial x'),bounded(job.y0,-4,4,'Initial y')];
  const {A,stats,orbit,matrix}=system(job), flow=orbit(seed), rows=[];
  const field=[], background=[];
  const [[a,b],[c,d]]=stats.A;
  for(let i=0;i<=RATE*END;i++){
    const t=i/RATE, point=flow(t);
    rows.push({t,point,matrix:matrix(t),norm:Math.hypot(...point)});
    if(i%48===0)yield;
  }
  for(let i=-9;i<=9;i++)for(let j=-7;j<=7;j++){
    const x=i/2,y=j/2;
    // Integer hundredths preserve true zeros on the half-unit grid.
    const dx=Math.round(100*a)*i+Math.round(100*b)*j;
    const dy=Math.round(100*c)*i+Math.round(100*d)*j;
    if(dx||dy)field.push({p:[x,y],u:unit([dx,dy])});
  }
  if(stats.rank){
    for(const p of [[3,1],[1,3],[-1,3],[-3,1],[-3,-1],[-1,-3],[1,-3],[3,-1],[1,0],[-1,0],[0,1],[0,-1]]){
      const curve=orbit(p), path=[];
      const length=stats.kind==='complex'?Math.min(4,Math.PI/stats.omega):4;
      for(let k=-120;k<=120;k++)path.push(curve(k*length/120));
      background.push(path);
      yield;
    }
  }
  const fixed=rows[1].point.every((x,i)=>x===seed[i]);
  return {mode:'e8',...stats,seed,rows,background,field,fixed,links:connections(A,seed)};
}
