// Fixed inputs, actual explorer answers and the points used for drawing.
import { compute, SETTINGS } from '../../assets/kv/ode/geometry.js';
import { examples } from '../../assets/kv/ode/guide.js';
import { field } from '../../assets/kv/calc/vector.js';
import { flowLine } from '../../assets/kv/calc/fieldline.js';

function sample(job) {
  const it = compute(job);
  let r;
  do { r=it.next(); } while (!r.done);
  const { data,scene } = r.value;
  return { job, data, traces:scene.traces, ticks:scene.ticks, vertical:scene.vertical };
}
const fields = examples.e1.map(p=>sample({ mode:'e1',compare:true,...p }));
fields.push(sample({ mode:'e1',src:'x/x',a:[0,0] }));
fields.push(sample({ mode:'e1',src:'-25*y',a:[0,1] }));
const ivps = [];
for (const preset of examples.e2) {
  for (const params of [{}, {a:[-.7,-1.2],k:.6,cap:2.3,q:-2}, {a:[0,0]}, {a:[.5,3]},
    {a:[1.1,.4],k: ['linear','variable','ramp'].includes(preset.model)?0:1.2,cap:.3}]) {
    const a = sample({mode:'e2', ...preset, ...params, probe:.25});
    delete a.ticks;
    ivps.push(a);
  }
}
const forms = examples.e3.map(p=>sample({ mode:'e3',...p }));
const convergence = [.32,.16,.08,.04].map(h=>{
  const out=flowLine(field(['1','y']),[0,1],{ ...SETTINGS, step:h,maxStep:h,atol:1,rtol:0,maxSteps:Math.round(1.6/h) });
  return {h, point:out.points.at(-1)};
});
console.log(JSON.stringify({fields,ivps,forms,convergence}));
