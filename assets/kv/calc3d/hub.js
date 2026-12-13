// The Calculo 3D hub (Milestone 3A): "continue where you left off" and how many investigations are done, from this
// browser's own saved progress for Calculo 3D only (the lab's store and its activities' store). Linearia's progress
// is not read. Nothing is read from or sent to a server.
import { createLabStore, lessonProgress } from '../learn/labstore.js';
import { browserStorage } from '../learn/progress.js';

const box = document.getElementById('la-resume');
try {
  const { storage } = browserStorage(), d = createLabStore('calculo-3d', storage).data(), L = lessonProgress('calculo-3d', storage).data(), cands = [];
  for (const a of document.querySelectorAll('.la-quick a[data-slug]')) {
    const ex = d.explorers[a.dataset.slug]; if (!ex) continue;
    const done = Object.keys(ex.done || {}).length;
    if (done) { const s = document.createElement('span'); s.className = 'la-badge c3-done'; s.textContent = `${done} done`; s.setAttribute('aria-label', `${done} investigation${done === 1 ? '' : 's'} done`); a.after(' ', s); }
    const t = Math.max(ex.visited || 0, ...Object.values(ex.done || {}).filter((x) => typeof x === 'number'));
    if (t > 0) cands.push({ t, href: a.getAttribute('href'), title: a.textContent, kind: 'explorer' });
  }
  for (const a of document.querySelectorAll('.la-lessons a[data-lesson]')) {
    const l = L.lessons[a.dataset.lesson]; if (!l || !l.updated) continue;
    cands.push({ t: l.updated, href: a.getAttribute('href') + (l.stage ? `#${l.stage}` : ''), title: a.textContent, kind: 'guided activity' });
  }
  cands.sort((x, y) => y.t - x.t);
  if (box && cands.length) {
    const c = cands[0], link = document.createElement('a');
    link.href = c.href; link.textContent = c.title;
    box.append('Continue where you left off: ', link, ` (the ${c.kind} with the most recent progress saved in this browser).`);
    box.hidden = false;
  }
} catch { /* no storage: nothing to continue */ }
