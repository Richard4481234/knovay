// Turns a (validated) lesson definition into HTML. Used by tools/build.mjs to write the page, so the whole lesson
// is readable without JavaScript, and by the runtime for the parts that change (new practice numbers, mastery items).
// Text is escaped; the only markup is $math$, **bold**, *italic* and [links](https://…knovay.com/…).
import { STAGE_LABELS } from './schema.js?v=40075fd7c3';
import { SIMS } from './sims/manifest.js';
import { drawParams, fill } from './check.js';

export function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// Math between $…$: single letters become <var>, ^2 / ^{…} superscripts, _1 subscripts, * a multiplication sign,
// and [[a, b], [c, d]] a bracketed matrix (rows in order; any size up to 4 × 4) with a spoken reading.
const MATRIX = /(\[\[[^[\]]*\](?:\s*,\s*\[[^[\]]*\])*\])/;
function matrixHTML(src) {
  const rows = src.slice(2, -2).split(/\]\s*,\s*\[/).map((r) => r.split(',').map((x) => x.trim().replace(/^-/, '−')));
  const c = rows[0].length;
  if (rows.length > 4 || c > 4 || rows.some((r) => r.length !== c || r.some((x) => !x))) return null;
  const said = `the ${rows.length} × ${c} matrix with rows ${rows.map((r) => r.join(', ')).join('; then ')}`;
  return `<span class="kl-mat"><span class="kl-vh">${esc(said)}</span><span class="kl-mat-v kl-mat-c${c}" aria-hidden="true">${rows.flat().map((x) => `<span>${mathBody(x)}</span>`).join('')}</span></span>`;
}
export function math(src) {
  const parts = String(src).split(MATRIX);
  return `<span class="kv-math">${parts.map((p, i) => (i % 2 ? matrixHTML(p) ?? mathBody(p) : mathBody(p))).join('')}</span>`;
}
function mathBody(src) {
  let s = esc(src).replace(/\s\*\s/g, ' × ').replace(/\bsqrt\s*\(/g, '√(');
  s = s.replace(/\^\{([^}]*)\}/g, '<sup>$1</sup>').replace(/\^(−?-?[0-9A-Za-z.]+)/g, '<sup>$1</sup>');
  s = s.replace(/_\{([^}]*)\}/g, '<sub>$1</sub>').replace(/_([0-9A-Za-z]+)/g, '<sub>$1</sub>');
  // single-letter variables outside tags and entities (a, b, c, x, n, g, v, θ …); words like "sin", "ln" stay upright
  s = s.split(/(<[^>]+>|&[a-z#0-9]+;)/).map((part) => (part.startsWith('<') || part.startsWith('&') ? part
    : part.replace(/(^|[^A-Za-zα-ωΑ-Ω])([A-Za-zα-ωθ])(?![A-Za-zα-ω])/g, '$1<var>$2</var>'))).join('');
  return s;
}
export function inline(src) {
  const parts = String(src).split(/(\$[^$]+\$)/);
  return parts.map((p) => {
    if (p.startsWith('$') && p.endsWith('$') && p.length > 2) return math(p.slice(1, -1));
    let s = esc(p);
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => (/^(https:\/\/([a-z0-9-]+\.)?knovay\.com\/|\/)/.test(u) ? `<a href="${u}">${t}</a>` : t));
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>');
    return s;
  }).join('');
}

/* ---------------------------------------------------------------- figures (static, described for screen readers) */
const FIG = {
  'pythagoras-rearrangement': () => {
    const u = 22, P = (x, y) => `${x * u},${y * u}`;
    const tri = (pts, cls = 'kl-fig-tri') => `<polygon class="${cls}" points="${pts.map(([x, y]) => P(x, y)).join(' ')}"/>`;
    const left = [tri([[0, 0], [3, 0], [0, 4]]), tri([[3, 0], [7, 0], [7, 3]]), tri([[7, 3], [7, 7], [4, 7]]), tri([[4, 7], [0, 7], [0, 4]]), `<polygon class="kl-fig-c" points="${P(3, 0)} ${P(7, 3)} ${P(4, 7)} ${P(0, 4)}"/>`, `<text x="${3.5 * u}" y="${3.7 * u}" class="kl-fig-label">c²</text>`].join('');
    const right = [`<rect class="kl-fig-a" x="0" y="0" width="${3 * u}" height="${3 * u}"/>`, `<rect class="kl-fig-b" x="${3 * u}" y="${3 * u}" width="${4 * u}" height="${4 * u}"/>`,
      tri([[3, 0], [7, 0], [7, 3]]), tri([[3, 0], [3, 3], [7, 3]]), tri([[0, 3], [3, 3], [3, 7]]), tri([[0, 3], [0, 7], [3, 7]]),
      `<text x="${1.5 * u}" y="${1.8 * u}" class="kl-fig-label">a²</text>`, `<text x="${5 * u}" y="${5.3 * u}" class="kl-fig-label">b²</text>`].join('');
    return `<svg viewBox="-4 -4 ${16 * u + 8} ${7 * u + 8}" class="kl-fig-svg" role="img" aria-labelledby="fig-pyth-t"><title id="fig-pyth-t">Two equal squares of side a + b. On the left, four copies of the right triangle leave a tilted square of area c². On the right, the same four triangles leave two squares, of areas a² and b².</title>
<g>${left}<rect class="kl-fig-frame" x="0" y="0" width="${7 * u}" height="${7 * u}"/></g><g transform="translate(${9 * u},0)">${right}<rect class="kl-fig-frame" x="0" y="0" width="${7 * u}" height="${7 * u}"/></g></svg>`;
  },
  'projectile-components': () => `<svg viewBox="0 0 320 180" class="kl-fig-svg" role="img" aria-labelledby="fig-proj-t"><title id="fig-proj-t">The launch velocity v at angle θ splits into a horizontal part v cos θ, which stays the same throughout the flight, and a vertical part v sin θ, which gravity g reduces steadily.</title>
<line x1="40" y1="150" x2="300" y2="150" class="kl-fig-axis"/><line x1="40" y1="150" x2="200" y2="50" class="kl-fig-v" marker-end="url(#kl-arrow)"/><line x1="40" y1="150" x2="200" y2="150" class="kl-fig-comp" marker-end="url(#kl-arrow)"/><line x1="200" y1="150" x2="200" y2="50" class="kl-fig-comp" stroke-dasharray="5 4"/><line x1="260" y1="60" x2="260" y2="120" class="kl-fig-g" marker-end="url(#kl-arrow)"/>
<path d="M 80 150 A 40 40 0 0 0 74 129" class="kl-fig-angle"/><text x="86" y="140" class="kl-fig-label">θ</text><text x="105" y="92" class="kl-fig-label">v</text><text x="100" y="170" class="kl-fig-label">v cos θ</text><text x="206" y="104" class="kl-fig-label">v sin θ</text><text x="268" y="96" class="kl-fig-label">g</text>
<defs><marker id="kl-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="kl-fig-arrowhead"/></marker></defs></svg>`,
  'riemann-methods': () => {
    const f = (x) => 0.25 + 0.75 * x * x, W = 120, H = 90;
    const panel = (method, ox, title) => {
      let s = '';
      for (let i = 0; i < 4; i++) {
        const x0 = i / 4, x1 = (i + 1) / 4;
        const X = (x) => ox + 10 + x * (W - 20), Y = (y) => H - 10 - y * (H - 25);
        if (method === 'trap') s += `<polygon class="kl-fig-rect" points="${X(x0)},${Y(0)} ${X(x0)},${Y(f(x0))} ${X(x1)},${Y(f(x1))} ${X(x1)},${Y(0)}"/>`;
        else { const y = f(method === 'left' ? x0 : method === 'right' ? x1 : (x0 + x1) / 2); s += `<rect class="kl-fig-rect" x="${X(x0)}" y="${Y(y)}" width="${X(x1) - X(x0)}" height="${Y(0) - Y(y)}"/>`; }
      }
      let d = ''; for (let k = 0; k <= 40; k++) { const x = k / 40; d += (k ? ' L' : 'M') + (ox + 10 + x * (W - 20)).toFixed(1) + ',' + (H - 10 - f(x) * (H - 25)).toFixed(1); }
      return `${s}<path d="${d}" class="kl-fig-curve"/><text x="${ox + W / 2}" y="${H + 14}" class="kl-fig-label kl-fig-small" text-anchor="middle">${title}</text>`;
    };
    return `<svg viewBox="0 0 ${4 * W + 10} ${H + 22}" class="kl-fig-svg" role="img" aria-labelledby="fig-riem-t"><title id="fig-riem-t">The same increasing, concave-up curve approximated four ways with four pieces: left rectangles fall short, right rectangles overshoot, midpoint rectangles are close, and trapezoids sit slightly above the curve.</title>${panel('left', 0, 'Left')}${panel('right', W, 'Right')}${panel('mid', 2 * W, 'Midpoint')}${panel('trap', 3 * W, 'Trapezoid')}</svg>`;
  },
};

/* ---------------------------------------------------------------- blocks */
export function questionHTML(q, { scope, seed = 1, mastery = false, number } = {}) {
  const params = scope || (q.params ? drawParams(q.params, seed, q.reject) : {});
  const qid = `q-${q.id}${number != null ? '-' + number : ''}`;
  const prompt = inline(fill(q.prompt, params));
  let input;
  if (q.kind === 'number') {
    input = `<div class="kl-answer"><label for="${qid}-in">Your answer${q.unit ? ` (${esc(q.unit)})` : ''}</label><input id="${qid}-in" class="kl-input" inputmode="decimal" autocomplete="off" spellcheck="false" aria-describedby="${qid}-fb ${qid}-help"><p class="kl-help" id="${qid}-help">A number, or an expression such as sqrt(41) or 2pi/3.</p></div>`;
  } else {
    input = `<fieldset class="kl-choices"><legend class="kl-vh">Choose one answer</legend>${q.options.map((o, i) => `<label class="kl-choice"><input type="radio" name="${qid}" value="${i}"> <span>${inline(fill(o, params))}</span></label>`).join('')}</fieldset>`;
  }
  const actions = [`<button type="submit" class="kv-btn kv-btn--primary kl-check">Check</button>`];
  if (!mastery && q.hints) actions.push(`<button type="button" class="kv-btn kv-btn--quiet kl-hint-btn" aria-controls="${qid}-hints">Hint</button>`);
  if (!mastery && q.solution) actions.push(`<button type="button" class="kv-btn kv-btn--quiet kl-solution-btn" aria-controls="${qid}-sol">Show the solution</button>`);
  if (!mastery && q.params) actions.push(`<button type="button" class="kv-btn kv-btn--quiet kl-new-btn">New numbers</button>`);
  return `<form class="kl-question" data-qid="${esc(q.id)}" id="${qid}" novalidate>
<p class="kl-prompt">${number != null ? `<span class="kl-qnum">${number}.</span> ` : ''}${prompt}</p>
${input}
<div class="kl-actions">${actions.join('')}</div>
<p class="kl-feedback" id="${qid}-fb" role="status" aria-live="polite"></p>
${!mastery && q.hints ? `<ol class="kl-hints" id="${qid}-hints" hidden>${q.hints.map((h) => `<li hidden>${inline(fill(h, params))}</li>`).join('')}</ol>` : ''}
${!mastery && q.solution ? `<div class="kl-solution" id="${qid}-sol" hidden><p><strong>Solution.</strong> ${inline(fill(q.solution, params))}</p></div>` : ''}
</form>`;
}

function block(b, lesson) {
  switch (b.type) {
    case 'text': return `<p>${inline(b.text)}</p>`;
    case 'list': { const t = b.ordered ? 'ol' : 'ul'; return `<${t}>${b.items.map((i) => `<li>${inline(i)}</li>`).join('')}</${t}>`; }
    case 'math': return `<p class="kl-display" role="math" aria-label="${esc(b.label || b.display)}">${math(b.display)}</p>`;
    case 'callout': {
      const label = { misconception: 'Common misconception', assumption: 'Assumptions', note: 'Note', proof: 'Proof', evidence: 'Evidence or proof?' }[b.kind];
      return `<aside class="kl-callout kl-callout--${b.kind}"><p class="kl-callout-title">${esc(b.title || label)}</p><p>${inline(b.text)}</p></aside>`;
    }
    case 'figure': return `<figure class="kl-figure">${FIG[b.figure]()}<figcaption>${inline(b.caption)}</figcaption></figure>`;
    case 'sim': return `<div class="kl-sim-slot" data-config="${esc(JSON.stringify(b.config || {}))}"><noscript><p class="kl-noscript">The interactive ${esc(SIMS[lesson.sim].title.toLowerCase())} needs JavaScript. The rest of the lesson can be read without it.</p></noscript></div>`;
    case 'predict': {
      const pid = `p-${b.id}`;
      const field = b.kind === 'choice'
        ? `<fieldset class="kl-choices"><legend class="kl-vh">Your prediction</legend>${b.options.map((o, i) => `<label class="kl-choice"><input type="radio" name="${pid}" value="${i}"> <span>${inline(o)}</span></label>`).join('')}</fieldset>`
        : `<label for="${pid}-in">Your prediction${b.unit ? ` (${esc(b.unit)})` : ''}</label> <input id="${pid}-in" class="kl-input kl-input--short" inputmode="decimal" autocomplete="off">`;
      return `<form class="kl-predict" data-predict="${esc(b.id)}" novalidate><p class="kl-prompt">${inline(b.prompt)}</p>${field}<div class="kl-actions"><button type="submit" class="kv-btn kv-btn--primary">Save my prediction</button></div><p class="kl-feedback" role="status" aria-live="polite"></p></form>`;
    }
    case 'task': return `<div class="kl-task" data-task="${esc(b.id)}"><p class="kl-task-head"><span class="kl-task-state" aria-hidden="true"></span><span class="kl-task-text">${inline(b.text)}</span> <span class="kl-task-status">Not done yet</span></p>${b.hint ? `<details class="kl-task-hint"><summary>Hint</summary><p>${inline(b.hint)}</p></details>` : ''}<p class="kl-task-done" hidden>${inline(b.done)}</p></div>`;
    case 'record': {
      const head = b.columns.map((c) => `<th scope="col">${inline(c.label)}</th>`).join('');
      return `<div class="kl-record" data-record="${esc(b.id)}"><p>${inline(b.text)}</p><div class="kl-table-wrap" tabindex="0" role="group" aria-label="Your measurements"><table class="kl-table"><caption class="kl-vh">Your measurements</caption><thead><tr>${head}<th scope="col"><span class="kl-vh">Remove</span></th></tr></thead><tbody></tbody></table></div><p class="kl-empty">No measurements yet.</p><div class="kl-actions"><button type="button" class="kv-btn kv-btn--primary kl-record-btn">Record this measurement</button></div><p class="kl-feedback" role="status" aria-live="polite"></p></div>`;
    }
    case 'reveal': return `<div class="kl-reveal"${b.prediction ? ` data-prediction="${esc(b.prediction)}"` : ''}${b.after ? ` data-after="${esc(b.after.join(' '))}"` : ''}><p class="kl-reveal-yours" hidden></p><p>${inline(b.text)}</p></div>`;
    case 'question': return questionHTML(b.question);
    case 'mastery': return `<div class="kl-mastery" data-mastery="${esc(b.id)}"><p>${inline(b.text)}</p><p class="kl-mastery-rule">${b.items} questions with new numbers each time. Pass with ${b.pass} correct on the first try. There are no hints or worked solutions until you finish.</p><div class="kl-actions"><button type="button" class="kv-btn kv-btn--primary kl-mastery-start">Start the mastery check</button></div><div class="kl-mastery-items"></div><p class="kl-feedback kl-mastery-result" role="status" aria-live="polite"></p></div>`;
  }
  return '';
}

export function lessonHTML(lesson, { crumbs = '', related = [] } = {}) {
  const stages = lesson.stages;
  const nav = `<nav class="kl-stepper" aria-label="Lesson stages"><ol>${stages.map((s, i) => `<li><a href="#${s.id}" data-stage-link="${s.id}"><span class="kl-step-n">${i + 1}</span><span class="kl-step-kind">${STAGE_LABELS[s.kind]}</span><span class="kl-step-title">${inline(s.title)}</span><span class="kl-step-done kl-vh"></span></a></li>`).join('')}</ol></nav>`;
  const sections = stages.map((s, i) => `<section class="kl-stage" id="${s.id}" data-stage="${s.id}" data-kind="${s.kind}" aria-labelledby="${s.id}-h">
<p class="kl-stage-kind">Stage ${i + 1} of ${stages.length}: ${STAGE_LABELS[s.kind]}</p>
<h2 id="${s.id}-h" tabindex="-1">${inline(s.title)}</h2>
${s.blocks.map((b) => block(b, lesson)).join('\n')}
<div class="kl-stage-nav">${i > 0 ? `<a class="kv-btn kv-btn--quiet" href="#${stages[i - 1].id}" data-go="${stages[i - 1].id}">Back: ${esc(STAGE_LABELS[stages[i - 1].kind])}</a>` : ''}${i < stages.length - 1 ? `<a class="kv-btn kv-btn--primary" href="#${stages[i + 1].id}" data-go="${stages[i + 1].id}">Next: ${esc(STAGE_LABELS[stages[i + 1].kind])}</a>` : ''}</div>
</section>`).join('\n');
  const misc = lesson.misconceptions.map((m) => `<li><p><strong>${inline(m.belief)}</strong></p><p>${inline(m.correction)}</p></li>`).join('');
  return `<div class="kv-pagehead"><div class="kv-wrap">${crumbs}<p class="kl-eyebrow">${esc(lesson.level)} level, about ${lesson.minutes} minutes</p><h1>${inline(lesson.title)}</h1><p class="kv-lede">${inline(lesson.summary)}</p>
<div class="kl-lesson-tools"><button type="button" class="kv-btn kv-btn--quiet kl-bookmark" aria-pressed="false" hidden>Bookmark this lesson</button><p class="kl-resume" hidden></p></div></div></div>
<div class="kv-wrap kl-layout">
<aside class="kl-side">
<section class="kl-about" aria-labelledby="kl-goals-h"><h2 id="kl-goals-h">You will be able to</h2><ul>${lesson.objectives.map((o) => `<li>${inline(o)}</li>`).join('')}</ul>
<h3>Before you start</h3><ul>${lesson.prerequisites.map((o) => `<li>${inline(o)}</li>`).join('')}</ul></section>
${nav}
<p class="kl-progress-note" role="status" aria-live="polite"></p>
</aside>
<div class="kl-main">
${sections}
<section class="kl-misconceptions" aria-labelledby="kl-misc-h"><h2 id="kl-misc-h">Common misconceptions</h2><ul>${misc}</ul></section>
${related.length ? `<section class="kl-related" aria-labelledby="kl-rel-h"><h2 id="kl-rel-h">Keep exploring</h2><ul>${related.map((r) => `<li><a href="${esc(r.url)}">${esc(r.title)}</a> <span class="kl-muted">${esc(r.productName)}</span></li>`).join('')}</ul></section>` : ''}
</div>
</div>
<script type="application/json" id="kl-lesson">${JSON.stringify(lesson, (k, v) => (k.startsWith('$') ? undefined : v)).replace(/</g, '\\u003c')}</script>`;   // authoring notes ($comment) stay out of the page
}
