// One-sided transforms of a finite real exponential-polynomial basis.
// The shared expression tree is the only parser. No general integration or
// inverse contour integration is attempted. Unsupported forms fail closed.
import * as S from '../calc/sym.js';
import { rational, same } from '../calc/ratfun.js';
import { Q } from '../la/rational.js';

const O=Q.ZERO, I=Q.ONE, t=S.variable('t'), s=S.variable('s');
const {num,mul,add,sub,div,pow,int,fn}=S;
const square=u=>pow(u,int(2));
const sum=u=>u.t==='add'?u.a:[u];
const factors=u=>u.t==='mul'?u.a:[u];
const unresolved=reason=>{throw Error('Unresolved. '+reason);};
const shape=()=>unresolved('Use a sum of powers through t⁶, exponentials, sine or cosine. An exponential may multiply any one of these terms.');
const inverseShape=()=>unresolved('Try a proper fraction with a linear or quadratic denominator, or a constant over a shifted power up to 7. Use rational rates and frequencies.');
const factorial=n=>n<2?1:n*factorial(n-1);
function boundedAtom(a){
  if(a.abs().cmp(10000)>0||a.d>1000000n)unresolved('Use simpler rational coefficients.');
  return a;
}
export const atom=(c,a=O,kind='power',n=0,w=O)=>({c,a,kind,n,w});

// Combine like modes before finding the rightmost surviving pole. This also
// handles the zero function and cancellations between inverse fractions.
export function collect(items) {
  const table=new Map();
  for(const x of items){
    const key=[x.a,x.kind,x.n,x.w].join('|');
    const c=(table.get(key)?.c??O).add(x.c);
    if(c.isZero())table.delete(key);
    else table.set(key,{...x,c});
  }
  if(table.size>12)unresolved('Keep the result to twelve distinct terms.');
  return [...table.values()].map(x=>{
    boundedAtom(x.c);boundedAtom(x.a);boundedAtom(x.w);
    if(x.a.cmp(-6)<0||x.a.cmp(2)>0||x.w.cmp(10)>0)
      unresolved('Growth rates must lie between −6 and 2 and angular frequencies at most 10.');
    return x;
  });
}
function linear(u,name) {
  if(u.t==='v'&&u.name===name)return I;
  if(u.t==='mul'&&u.a.length===2&&u.a[0].t==='n'&&u.a[1].t==='v'&&u.a[1].name===name)
    return boundedAtom(u.a[0].q);
  unresolved('Use a multiple of '+name+' as the argument.');
}

function timeAtom(u){
  let c=I,a=O,w=O,n=0,kind='power';
  for(const f of factors(u)){
    if(f.t==='n')c=c.mul(f.q);
    else if(f.t==='v')n++;
    else if(f.t==='pow'&&f.b.t==='v'&&f.e.t==='n'&&f.e.q.isInteger()&&f.e.q.sign()>0)n+=f.e.q.toNumber();
    else if(f.t==='fn'&&f.f==='exp')a=a.add(linear(f.x,'t'));
    else if(f.t==='fn'&&['sin','cos'].includes(f.f)&&kind==='power'){
      kind=f.f;
      const b=linear(f.x,'t');
      if(b.sign()<0&&kind==='sin')c=c.neg();
      w=b.abs();
    }else shape();
  }
  if(n>6||(n&&kind!=='power'))shape();
  return atom(c,a,kind,n,w);
}

// Expand only sums multiplied by a supported scalar, polynomial or exponential.
// In particular t*(t+1) and exp(-t)*(cos(t)+sin(t)) remain useful examples.
function expand(u) {
  if(u.t==='add')return u.a.flatMap(expand);
  if(u.t!=='mul')return [u];
  let list=[int(1)];
  for(const f of u.a){
    const parts=sum(f);
    if(parts.length*list.length>24)unresolved('This product would produce too many terms.');
    list=list.flatMap(v=>parts.map(p=>mul(v,p)));
  }
  return list;
}
export const fromTime=expr=>collect(expand(expr).map(timeAtom));

function read(source,name){
  if(typeof source!=='string'||!source.trim()||source.length>120)throw Error('Enter one expression of up to 120 characters.');
  const F=S.fromText(source,[name]);
  if(S.size(F.expr)>110)unresolved('Shorten the expression before applying the rules.');
  // Preserve original domain checks even if simplification cancels a factor.
  if(name==='t' && F.conditions.length)unresolved('The original time expression has a domain restriction. Use a function defined throughout t ≥ 0.');
  if(name==='s' && F.conditions.some(c=>c.rel!=='!=0'))inverseShape();
  return F;
}
export function forward(source,order){
  const F=read(source,'t'), base=fromTime(F.expr);
  const initial=[];
  let D=F;
  for(let i=0;i<order;i++){
    initial.push(S.subst(D.expr,{t:int(0)}));
    D=S.derivative(D,'t');
  }
  const items=order?fromTime(D.expr):base;
  const starts=initial.map(S.pretty);
  const original=expressions(base);
  let rule='';
  if(order===1)rule='ℒ{f′} = sF(s) − f(0), with f(0) = '+starts[0]+'.';
  if(order===2)rule='ℒ{f″} = s²F(s) − s f(0) − f′(0), with f(0) = '+starts[0]+' and f′(0) = '+starts[1]+'.';
  if(order){
    const expected=order===1?sub(mul(s,original.image),initial[0]):
      sub(sub(mul(square(s),original.image),mul(s,initial[0])),initial[1]);
    verifyImage(expected,items);
  }
  return {items,rule,starts,original:S.pretty(original.time),baseImage:S.pretty(original.image)};
}

function asCoefficients(poly){
  const out=[];
  for(const [key,v] of poly.terms){
    const n=Number(key);
    if(n>7||v.t.length!==1||v.t[0].c.slice(1).some(x=>!x.isZero()))inverseShape();
    out[n]=v.t[0].c[0];
  }
  return Array.from({length:out.length},(_,i)=>out[i]??O);
}
function rootQ(q){
  // Both parts must be perfect squares. Never promote a rounded root to exact.
  const root=n=>{
    if(n>9007199254740991n)inverseShape();
    const k=BigInt(Math.round(Math.sqrt(Number(n))));
    if(k*k!==n)inverseShape();
    return k;
  };
  return new Q(root(q.n),root(q.d));
}
function invertTerm(u){
  const quotient=rational(u,['s']);
  if(quotient.reason||quotient.den.isZero())inverseShape();
  const P=asCoefficients(quotient.num), D=asCoefficients(quotient.den);
  const k=D.length-1, lead=D[k];
  if(!P.length)return [];
  if(k<1||P.length>k)inverseShape();
  const p=P[0].div(lead), b=(P[1]??O).div(lead);
  const a=D[k-1].div(lead).div(-k);
  if(k===1)return [atom(p,a)];
  if(k>2){
    if(P.length!==1)inverseShape();
    for(let i=0;i<k;i++){
      const binomial=factorial(k)/(factorial(i)*factorial(k-i));
      if(!D[i].eq(lead.mul(binomial).mul(a.neg().pow(k-i))))inverseShape();
    }
    return [atom(p.div(factorial(k-1)),a,'power',k-1)];
  }
  const delta=D[0].div(lead).sub(a.mul(a)), r=p.add(b.mul(a));
  if(delta.isZero())return [atom(b,a),atom(r,a,'power',1)];
  const w=rootQ(delta.abs());
  if(delta.sign()>0)return [atom(b,a,'cos',0,w),atom(r.div(w),a,'sin',0,w)];
  return [atom(b.add(r.div(w)).div(2),a.add(w)),atom(b.sub(r.div(w)).div(2),a.sub(w))];
}
export function verifyImage(expr,items){
  const check=same(expr,expressions(items).image,['s']);
  if(check.kind!=='same')unresolved('Exact verification of the rational transform did not succeed.');
}
export function inverse(source){
  const F=read(source,'s');
  let delay=O;
  const rest=[];
  for(const f of factors(F.expr)){
    if(f.t==='fn'&&f.f==='exp')delay=delay.sub(linear(f.x,'s'));
    else rest.push(f);
  }
  if(delay.sign()<0||delay.cmp(4)>0||!delay.mul(4).isInteger())
    unresolved('Use a common nonnegative time delay up to 4 in steps of 0.25.');
  const image=mul(...rest);
  const items=collect(sum(image).flatMap(invertTerm));
  verifyImage(image,items);
  return {items,delay:delay.toNumber(),original:S.pretty(F.expr)};
}

export function pair({c,a,kind,n,w}){
  const z=sub(s,num(a)), E=fn('exp',mul(num(a),t));
  if(kind==='power'){
    const p=n?pow(t,int(n)):int(1);
    return {time:mul(num(c),E,p), image:div(num(c.mul(factorial(n))),pow(z,int(n+1)))};
  }
  return {time:mul(num(c),E,fn(kind,mul(num(w),t))),
    image:div(mul(num(c),kind==='sin'?num(w):z),add(square(z),num(w.mul(w))))};
}
export function expressions(items){
  const pairs=items.map(pair);
  return {time:add(...pairs.map(u=>u.time)),image:add(...pairs.map(u=>u.image))};
}
export function describePair(items,delay=0){
  const {time,image}=expressions(items);
  const d=num(Q.parse(String(delay)));
  const delayed=delay && items.length;
  const signal=delayed?S.subst(time,{t:sub(t,d)}):time;
  const transform=delayed?mul(fn('exp',mul(int(-1),d,s)),image):image;
  return {
    signal:delayed?'H(t − '+delay+') ['+S.pretty(signal)+']':S.pretty(time),
    transform:S.pretty(transform),baseTransform:S.pretty(image),
    timeSource:S.text(time),imageSource:S.text(image),
    rules:items.map(x=>{
      const p=pair(x);
      return [S.pretty(p.time),S.pretty(p.image)];
    })
  };
}
