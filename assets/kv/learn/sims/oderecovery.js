import { mountInvestigation } from '../../ode/lesson-plot.js';
import { recovery } from '../../ode/lesson-models.js';
export function mount(parent){
  return mountInvestigation(parent,'oderecovery',{damping:0,offset:2},recovery,
    {"trace":"Trace","delta":"Discriminant","real":"Largest real part","initial":"Initial distance","end":"Distance at t = 8"},
    'The gold point begins at rest. The white point shows the state after eight seconds. The arrow follows the motion. Both axes use the same scale.');
}
