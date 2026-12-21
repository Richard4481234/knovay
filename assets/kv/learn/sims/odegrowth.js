import { mountInvestigation } from '../../ode/lesson-plot.js';
import { growth } from '../../ode/lesson-models.js';
export function mount(parent){
  return mountInvestigation(parent,'odegrowth',{start:1,rate:1},growth,
    {"slope":"Initial slope","final":"Population at t = 4","gap":"Distance from 3"},
    'Short segments show the slope at each population. The green curve follows y′ = r y(1 − y/3). The dashed line marks y = 3. Gold marks the start and white marks the end.');
}
