// Export the exact jobs used in the preview. All reference calculations live in Python.
import { compute } from '../../assets/kv/ode/geometry.js';
import { GRIDS } from '../../assets/kv/ode/methods.js';
import { presets } from '../../assets/kv/ode/dynamics-guide.js';
function sample(job){
  const it=compute(job);
  let out;
  do {out=it.next();}while(!out.done);
  return {job,data:out.value};
}
const steps=presets.e4.flatMap(p=>GRIDS.map(h=>sample({mode:'e4',...p,h})));
steps.push(...[
  {model:'decay',lambda:-4,h:.5,y0:1},{model:'decay',lambda:-40,h:1,y0:2},
  {model:'stiff',lambda:-25,h:.25,y0:.35},{model:'growth',lambda:1.1,h:.125,y0:0},
  {model:'logistic',h:.25,y0:3},{model:'pole',h:.5,y0:0},{model:'pole',h:1,y0:4}
].map(p=>sample({mode:'e4',...p})));
const physical=presets.e5[0],general=presets.e5.at(-1);
const motion=[
  ...presets.e5,
  ...[{m:2,k:2,c:4,x0:-2,v0:3},{m:2,k:8,c:8,F:3,w:2,x0:0,v0:.3},
  {k:2,c:0,F:1,w:1.41,tuned:true},{k:2,c:0,F:1,w:1.41},
  {m:1,k:9,c:.01,F:3,w:3},{c:5.99,k:9,F:4.5,w:3.05},
  {c:6.01,k:9,x0:0,v0:2},{m:.5,c:30,k:.1,F:2,w:11.91},
  {m:5,c:0,k:.1,F:10,w:.1,v0:2},{m:1,c:0,k:9,F:2,w:3,x0:2,v0:-2},
  {m:.65,c:.13,k:6.41,F:1.7,w:3.14,x0:-1.4,v0:2.1}].map(x=>({...physical,...x})),
  ...[{c:0,k:0,x0:2,v0:-1},{c:0,k:-1,x0:1,v0:-1},{c:-2,k:1,x0:.5,v0:2},
  {c:2,k:0,x0:3,v0:-2},{c:-1,k:-2,x0:-1,v0:0}].map(x=>({...general,...x}))
].map(p=>sample({mode:'e5',...p}));
console.log(JSON.stringify({steps,motion}));
