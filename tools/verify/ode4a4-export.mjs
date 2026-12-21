// This side of the comparison only evaluates the application.
import { phasePortrait } from '../../assets/kv/ode/systems.js';
import { growth, steps, recovery } from '../../assets/kv/ode/lesson-models.js';
import { cases } from '../../assets/kv/ode/phase-guide.js';

const inputs=[...cases.map(c=>c.slice(1)),
  [6,6,6,6,1,-1],[-6,6,6,-6,2,2],[6,6,-6,-6,3,4],
  [1,2,3,4,0,0],[.01,6,0,.02,1,-1],[0,6,-.01,0,5,4],
  [.5,.25,-1,-.5,1,-2],[0,0,-2,0,4,0],[1,0,4,1,0,1],
  [6,6,6,5.99,3,-3],[-6,0,0,-6,-2,1],[0,0,0,3,2,0],
  [1.1,2.2,2.2,-2.2,1,-2],[-6,6,0,6,3,0],[.01,6,-6,0,5,4],
  [0,1,-1,-1.99,1,0],[0,1,-1,-2.01,1,0],[1,6,0,-1,-3,1],
  [1,6,-1,-4,-3,1],[2,3,4,6,3,-2],[0,1,-1,0,2,0],
  [0,0,-.1,-.3,1,.4],[0,.03,-.02,.05,-1,2],[.01,0,0,-.01,.33,.67]];
const systems=inputs.map(([a,b,c,d,x0,y0])=>{
  const g=phasePortrait({a,b,c,d,x0,y0});
  let r;do{r=g.next();}while(!r.done);
  const {rows,background,field,links,...stat}=r.value;
  return {input:[a,b,c,d,x0,y0],...stat,rows:rows.filter((_,i)=>i%12===0||i===1),arrows:field.length};
});
const activities=[];
for(const start of [0,.5,1.5,3,4,6])for(const rate of [.5,1,2])activities.push(growth({start,rate}));
for(const rate of [2,3,4,5,6,7,8])for(let level=0;level<=5;level++)activities.push(steps({rate,level}));
for(const offset of [1,3])for(const damping of [-1,0,.5,1,2,3,4])activities.push(recovery({offset,damping}));
console.log(JSON.stringify({systems,activities}));
