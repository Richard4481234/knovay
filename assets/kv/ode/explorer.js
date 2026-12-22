import { firstOrder } from './first-order.js';
import { dynamics } from './dynamics.js';
import { analysisLab } from './analysis-lab.js';
import { phaseLab } from './phase-lab.js';

const root = document.querySelector('[data-ode]');
const mode = root.dataset.ode;
const modes = [
  ['direction-fields','Fields'], ['first-order-equations','First order'],
  ['exact-equations','Exact'], ['numerical-methods','Methods'], ['second-order-equations','Oscillators'],
  ['series-solutions','Series'], ['laplace-transforms','Laplace'], ['systems-phase-portraits','Systems']
];
const nav = modes.map(([slug,name],i)=>`<a href="../${slug}/" ${mode==='e'+(i+1)?'aria-current="page"':''}>E${i+1} · ${name}</a>`).join('');
const workerURL = new URL('./worker.js',import.meta.url);
if(mode==='e4'||mode==='e5')dynamics(root,nav,workerURL);
else if(mode==='e6'||mode==='e7')analysisLab(root,nav,workerURL);
else if(mode==='e8')phaseLab(root,nav,workerURL);
else firstOrder(root,nav,workerURL);
