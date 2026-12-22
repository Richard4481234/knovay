import { Q } from '../la/rational.js';

// With a double root each component is (a + b t) exp(root t). Resolve
// cancellation in the polynomial before multiplying by a potentially huge scale.
export function repeatedMode(root, initial, linear) {
  const rate = root.toNumber();
  return t => {
    const scale = Math.exp(rate * t);
    const time = Q.parse(String(t));
    return initial.map((a,i) => a.add(linear[i].mul(time)).toNumber() * scale);
  };
}
