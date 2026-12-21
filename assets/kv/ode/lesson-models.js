// Bounded investigations for the shared lesson runtime. Use the same IVP,
// step functions and exact matrix classification as the free explorers.
import { logisticSolution, advance, stability } from './methods.js';
import { system } from './systems.js';
const curve=(end,f,n=160)=>Array.from({length:n+1},(_,i)=>f(i*end/n));
export function growth({start,rate}){
  const ref=logisticSolution(start);
  const final=ref(rate*4);
  return {start,rate,slope:rate*start*(1-start/3),final,gap:Math.abs(3-final),
    title:'Population y versus time', domain:[0,4,0,Math.max(4.5,start*1.08)],
    curves:[[[0,3],[4,3]],curve(4,t=>[t,ref(rate*t)])]};
}
export function steps({level,rate}){
  const h=.5/(2**level),lambda=-rate, f=([,y])=>lambda*y;
  const [{gain},,{gain:rkGain}]=stability(lambda,h);
  let euler=1,rk=1;
  const E=[[0,1]],R=[[0,1]];
  for(let i=0;i<2/h;i++){
    euler=advance(0,f,i*h,euler,h);rk=advance(2,f,i*h,rk,h);
    E.push([(i+1)*h,euler]);R.push([(i+1)*h,rk]);
  }
  const exact=Math.exp(-2*rate);
  const vals=[...E,...R].map(p=>p[1]);
  return {level,rate,h,gain,rkGain,euler,rk,exact,error:Math.abs(euler-exact),rkError:Math.abs(rk-exact),
    title:'Decay over two time units',domain:[0,2,Math.min(0,...vals)*1.1,Math.max(...vals)*1.1],
    curves:[E,curve(2,t=>[t,Math.exp(-rate*t)]),R]};
}
export function recovery({damping,offset}){
  const {stats,orbit}=system({a:0,b:1,c:-1,d:-damping});
  const path=curve(8,orbit([offset,0]),320), end=Math.hypot(...path.at(-1));
  const cap=Math.max(3.2,...path.map(p=>Math.max(...p.map(Math.abs))*1.06));
  return {damping,offset,trace:-damping,delta:damping**2-4,end,initial:offset,
    real:Math.max(...stats.roots.map(x=>x.re)),stable:+(stats.stability!=='unstable'),attracts:+(stats.stability==='sink'),
    title:'Position x and velocity v',domain:[-cap,cap,-cap,cap],curves:[[],path],portrait:true};
}
