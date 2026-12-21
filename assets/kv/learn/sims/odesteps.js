import { mountInvestigation } from '../../ode/lesson-plot.js';
import { steps } from '../../ode/lesson-models.js';
export function mount(parent){
  return mountInvestigation(parent,'odesteps',{level:0,rate:5},steps,
    {"h":"Step h","gain":"Euler multiplier","rkGain":"RK4 multiplier","exact":"Exact y(2)","euler":"Euler y(2)","rk":"RK4 y(2)","error":"Euler error","rkError":"RK4 error"},
    'The exact solution is solid green. Dashed gold shows Euler and dotted purple shows RK4. Both start at 1. The vertical scale adjusts to the computed values.');
}
