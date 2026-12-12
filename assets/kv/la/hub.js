// The Linearia hub (Milestone 2D): "continue where you left off", from this browser's own saved progress (the
// "kv-learn" store that the explorers and guided lessons already keep). Nothing is read from or sent to a server.
// The candidates are the explorers and lessons listed on the page; the most recent saved activity wins.
import { createProgress, browserStorage } from '../learn/progress.js';

const box = document.getElementById('la-resume');
try {
  const d = createProgress(browserStorage().storage).data(), cands = [];
  for (const a of document.querySelectorAll('.la-quick a[data-slug]')) {
    const lab = d.labs[a.dataset.slug]; if (!lab) continue;
    const t = Math.max(lab.visited || 0, ...Object.values(lab.done || {}).filter((x) => typeof x === 'number'));
    if (t > 0) cands.push({ t, href: a.getAttribute('href'), title: a.textContent, kind: 'explorer' });
  }
  for (const a of document.querySelectorAll('.la-lessons a[data-lesson]')) {
    const l = d.lessons[a.dataset.lesson]; if (!l || !l.updated) continue;
    cands.push({ t: l.updated, href: a.getAttribute('href') + (l.stage ? `#${l.stage}` : ''), title: a.textContent, kind: 'guided lesson' });
  }
  cands.sort((x, y) => y.t - x.t);
  if (box && cands.length) {
    const c = cands[0], link = document.createElement('a');
    link.href = c.href; link.textContent = c.title;
    box.append('Continue where you left off: ', link, ` (the ${c.kind} with the most recent progress saved in this browser).`);
    box.hidden = false;
  }
} catch { /* no storage: nothing to continue */ }
