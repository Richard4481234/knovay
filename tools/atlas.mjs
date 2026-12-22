// Subject totals, study destinations and thumbnails always come from the live registry.
import { activities } from '../content/study/activities.mjs';

const groups = [
  ['physica', 'Physics'], ['geoproof', 'Geometry'], ['calculo', 'Calculus'],
  ['linear-algebra', 'Linear algebra'], ['games', 'Math games'], ['uil', 'UIL practice']
];
const quick = ['physica/projectile', 'geoproof/triangle-angle-sum', 'calculo/area-riemann'];
const units = { games: ['game', 'games'], uil: ['practice', 'categories'] };

export function atlasSections(reg, esc) {
  const subjects = groups.map(([product, name]) => {
    const [type, label] = units[product] || ['simulation', 'labs'];
    const count = reg.counts.byProduct[product];
    if (!count) throw Error('Missing Atlas group ' + product);
    return `<a class="at-subject" data-subject="${product}" href="/explore/?product=${product}&amp;type=${type}"><span aria-hidden="true" class="at-spot"></span><strong>${name}</strong><small>${count} ${label}</small></a>`;
  });
  const labs = quick.map(id => {
    const item = reg.items.find(i => i.id === id && i.type === 'simulation');
    if (!item) throw Error('Missing quick lab ' + id);
    const subject = groups.find(([p]) => p === item.product)[1];
    const mode = activities[id] ? 'learn' : 'explore';
    return `<a class="at-quick" data-subject="${item.product}" href="/study/?lab=${id}&amp;mode=${mode}"><span class="at-diagram"><img src="${esc(item.thumbnail)}" alt="" width="260" height="132" loading="lazy"></span><span class="at-detail"><small>${subject} · ${mode === 'learn' ? 'Guided' : 'Interactive'}</small><strong>${esc(item.title)}</strong></span></a>`;
  });
  return `<div class="kv-wrap at-browse">
<section aria-labelledby="at-subject-h"><div class="at-head"><h2 id="at-subject-h">Explore by subject</h2><a href="/explore/">View all resources <span aria-hidden="true">→</span></a></div>
<div class="at-subjects">${subjects.join('\n')}</div></section>
<section aria-labelledby="at-quick-h"><div class="at-head"><h2 id="at-quick-h">Try an experiment</h2><a href="/learn/#shorts">Five-minute investigations <span aria-hidden="true">→</span></a></div>
<div class="at-investigations">${labs.join('\n')}</div></section></div>`;
}
