// Fixed fixtures. Export the same plain results a browser worker would send.
import { compute } from '../../assets/kv/ode/geometry.js';
import { collections } from '../../assets/kv/ode/analysis-guide.js';
function run(job) {
  const iter=compute(job);
  for(let i=0;i<300;i++){
    const next=iter.next();
    if(next.done)return {job,data:next.value};
  }
  throw Error('Iteration budget exceeded');
}
const jobs=[];
const sample=(mode,i,edits={})=>jobs.push({mode,...collections[mode][i],...edits});
for(const [i,p] of collections.e6.entries()){
  sample('e6',i);
  for(const [center,y0,v0,degree] of [[.5,-1.25,.75,24],[-.75,1.3,-.5,19],[1.5,0,0,12],[-.25,.5,1,1]]){
    sample('e6',i,{center,y0,...('v0' in p?{v0}:{}),degree});
  }
}
sample('e6',4,{center:.5,y0:-.25,v0:3,degree:22});
sample('e6',4,{center:1.25,y0:-1,v0:.5,degree:24});
sample('e6',1,{center:1.25,degree:24});
sample('e6',3,{center:2,y0:5,v0:5,degree:24});
for(const i of collections.e7.keys())sample('e7',i);
for(const [source,sigma,delay] of [
  ['sin(2*t)',0,0],['sin(2*t)',-1,0],['exp(-t)',-1,0],
  ['exp(t/2)*cos(4*t)',.5,1],['exp(t/2)*cos(4*t)',.6,1],
  ['t^6*exp(-2*t)/6',-.5,2.25],['exp(-t)*(sin(t)+cos(t))',0,0],
  ['exp(t)-exp(t)+exp(-t)',0,0],['1-1',-2,1],['3*t^2-1',.2,4],
  ['exp(-2*t)+sin(3*t)',1.5,0],['2*exp(-3*t)*sin(4*t)',0,0]
])sample('e7',0,{source,sigma,delay});
for(const [source,sigma] of [
  ['(2*s+3)/(s^2+2*s+5)',0],['(s+2)/(s^2+3*s+2)',-1],['1/(s^2-1)',1.1],
  ['s/(s+1)^2',0],['exp(-2*s)/(s+2)',0],['1/(s-1)^7',2],
  ['1/s-1/s',0],['1/(s+1)+2/s^2',1],['(s+1)/(s^2+3*s+2)',-1.5],
  ['1/(s^2+1/4)',.5],['exp(-s/2)*(s+1)/((s+1)^2+9)',1]
])sample('e7',6,{source,sigma});
sample('e7',4,{source:'t^2*exp(-t)+1',sigma:0,delay:.5});
sample('e7',5,{source:'t+1',sigma:-2});
sample('e7',5,{source:'exp(-t)*(cos(t)+sin(t))',sigma:0});
for(const [k,y0,force] of [[0,3,2],[.5,4,2],[1,-2,0],[4,0,0],[1.25,-3,-1.5]])
  sample('e7',9,{k,y0,force,sigma:0});
for(const [k,w,y0,v0] of [[0,0,1,-1],[2,0,1,-2],[.5,0,1,1],[0,3,-2,1],[4,6,0,0],[.25,.01,5,-2],[.75,2.5,.5,-.4]])
  sample('e7',10,{k,w,y0,v0,sigma:0});
console.log(JSON.stringify(jobs.map(run)));
