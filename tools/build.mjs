// Knovay site build: registry + validation + generated pages.
//
//   data/extracted.json  (facts read from the live sites by tools/extract.mjs)
// + data/curation.json   (hand-edited subjects, levels, featured picks, search vocabulary)
// = data/registry.json   (the single source of truth for search, subject pages, counts and the sitemap)
//
// Then renders, without any framework:
//   - marked regions of index.html  (<!--kv:name--> … <!--/kv:name-->), so the homepage stays hand-editable
//   - explore/index.html, subjects/index.html, subjects/<slug>/index.html
//   - sitemap.xml
// Usage: node tools/build.mjs [--check]   (--check validates and fails on errors without writing files)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://knovay.com';
const CHECK_ONLY = process.argv.includes('--check');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const readJSON = (p) => JSON.parse(read(p));

export const TYPE_GROUP = { simulation: 'simulation', overview: 'guide', game: 'game', challenge: 'game', practice: 'practice', quiz: 'practice', tool: 'practice', 'pathway-index': 'guide' };
export const TYPE_GROUP_LABEL = { simulation: 'Simulations', game: 'Games', practice: 'Practice and contests', guide: 'Guided paths' };
const COUNTABLE = new Set(['simulation', 'game', 'practice']);   // item types that count toward subject and product totals (not quizzes, tools or guides)
const EXTRA_TITLES = { 'geoproof/quiz': 'Geometry quiz', 'geoproof/paths': 'Guided geometry paths', 'calculo/quiz': 'Calculus practice quiz',
  'uil/search': 'Search every UIL question', 'uil/coach': 'UIL coach view', 'games/daily': 'Daily challenge' };
const PRODUCT_ORDER = ['geoproof', 'physica', 'calculo', 'games', 'uil'];

export function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
const plural = (n, [one, many]) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;
const uniq = (a) => [...new Set(a.filter(Boolean))];

// ---------------------------------------------------------------- registry
export function buildRegistry(ext, cur) {
  const errors = [], warnings = [];
  const subjects = cur.subjects;
  const subjectBySlug = Object.fromEntries(subjects.map((s) => [s.slug, s]));
  const lists = cur.difficulty;
  const levelOf = {};
  for (const lv of ['Introductory', 'Advanced']) for (const id of lists[lv] || []) levelOf[id] = lv;

  const items = ext.items.map((x) => {
    const id = `${x.product}/${x.slug}`;
    const type = x.type;
    const typeGroup = TYPE_GROUP[type];
    const page = x.page || {};
    let title = x.title;
    if (x.product === 'uil' && type === 'practice') title = (x.slug.startsWith('aplus-') ? 'UIL A+ ' : 'UIL ') + x.title;
    if (EXTRA_TITLES[id]) title = EXTRA_TITLES[id];
    if (!title) title = page.h1 || page.title;
    const description = (x.blurb || page.description || '').trim();
    const summary = page.description && page.description !== description ? page.description.trim() : '';
    // Subjects: product/section/type rules, then the hand-listed secondary subjects.
    const subj = [];
    for (const s of subjects) {
      for (const r of s.rules || []) {
        if (r.product !== x.product) continue;
        if (r.type && r.type !== type) continue;
        if (r.section && r.section !== x.section) continue;
        if (!r.type && !COUNTABLE.has(type)) continue;   // section-only rules apply to countable items
        subj.push(s.slug);
      }
      if ((s.extraTypes || []).includes(type) && (s.rules || []).some((r) => r.product === x.product)) subj.push(s.slug);
    }
    if (id === 'games/daily') subj.push('number-and-algebra', 'logic-and-strategy');
    for (const s of cur.secondarySubjects[id] || []) subj.push(s);
    // Level: only for the simulation labs (games and contests have their own difficulty settings).
    let level = null;
    if (typeGroup === 'simulation' && ['geoproof', 'physica', 'calculo'].includes(x.product)) level = levelOf[id] || lists.default[x.product] || null;
    let gradeLevels = level ? cur.levelGrades[level] : null;
    if (x.product === 'uil' && type === 'practice') {
      const m = x.title.match(/\(grades? ([^)]+)\)/i);
      gradeLevels = m ? [`Grades ${m[1]}`] : ['High school'];
    }
    // Search words from the hub card that the title does not already carry, plus curated keywords.
    const titleWords = new Set(String(title).toLowerCase().split(/[^a-z0-9]+/));
    const fromHub = uniq(String(x.words || '').toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !titleWords.has(w) && !String(description).toLowerCase().includes(w)));
    const keywords = uniq([...(cur.keywords[id] || []), ...fromHub]);
    const thumb = x.thumbnail || `/assets/kv/thumbs/${x.product}/_mark.svg`;
    return {
      id, title, product: x.product, productName: cur.products[x.product].name, type, typeGroup,
      subjects: uniq(subj), topic: x.section || null, level, gradeLevels, description, summary, keywords,
      url: x.url, thumbnail: thumb, status: 'published',
      source: { repo: x.product === 'games' ? 'knovay' : x.product, file: x.product === 'games' ? 'games/index.html' + x.file : x.file },
    };
  });

  // ---- validation ----
  const ids = new Set();
  for (const it of items) {
    if (ids.has(it.id)) errors.push(`duplicate id ${it.id}`); ids.add(it.id);
    for (const k of ['id', 'title', 'url', 'product', 'type', 'description', 'thumbnail']) if (!it[k]) errors.push(`${it.id}: missing ${k}`);
    if (COUNTABLE.has(it.type) && !it.subjects.length) errors.push(`${it.id}: no subject`);
    for (const s of it.subjects) {
      if (!subjectBySlug[s]) errors.push(`${it.id}: unknown subject ${s}`);
      else if (subjectBySlug[s].status !== 'available') errors.push(`${it.id}: assigned to planned subject ${s}`);
    }
    if (!/^https:\/\/([a-z]+\.)?knovay\.com\//.test(it.url)) errors.push(`${it.id}: URL is not on knovay.com: ${it.url}`);
    if (!fs.existsSync(path.join(ROOT, it.thumbnail))) errors.push(`${it.id}: thumbnail missing ${it.thumbnail}`);
    if (it.level && !['Introductory', 'Intermediate', 'Advanced'].includes(it.level)) errors.push(`${it.id}: bad level ${it.level}`);
  }
  // Every URL must resolve to a file that existed when the sites were read.
  for (const x of ext.items) {
    const id = `${x.product}/${x.slug}`;
    if (x.product !== 'games' && x.page && x.page.missing) errors.push(`${id}: page not found at ${x.url}`);
    if (x.page && x.page.canonical && x.page.canonical !== x.url) warnings.push(`${id}: page canonical ${x.page.canonical} differs from listed URL ${x.url}`);
  }
  const refLists = { 'secondarySubjects': Object.keys(cur.secondarySubjects), 'difficulty.Introductory': lists.Introductory, 'difficulty.Advanced': lists.Advanced, featured: cur.featured, keywords: Object.keys(cur.keywords) };
  for (const [name, list] of Object.entries(refLists)) for (const id of list) if (!id.startsWith('$') && !ids.has(id)) errors.push(`curation ${name} refers to unknown id ${id}`);
  for (const lv of ['Introductory']) for (const id of lists[lv]) if ((lists.Advanced || []).includes(id)) errors.push(`${id} is both ${lv} and Advanced`);
  for (const s of subjects) {
    const n = items.filter((i) => i.subjects.includes(s.slug) && COUNTABLE.has(i.type)).length;
    if (s.status === 'available' && n === 0) errors.push(`subject ${s.slug} is marked available but has no content`);
    if (s.status === 'planned' && n > 0) errors.push(`subject ${s.slug} is marked planned but has ${n} items`);
  }
  for (const p of (cur.plannedTopics || []).filter((p) => p.terms)) if (p.subject && !subjectBySlug[p.subject]) errors.push(`planned topic refers to unknown subject ${p.subject}`);
  for (const p of ext.paths) for (const step of p.steps) if (!items.some((i) => i.product === 'geoproof' && i.title === step)) warnings.push(`guided path "${p.title}": step "${step}" does not match an explorer title`);

  // ---- counts (computed here only; nothing on the site hard-codes them) ----
  const counts = { total: 0, byProduct: {}, bySubject: {}, byTypeGroup: {} };
  for (const it of items) {
    if (!COUNTABLE.has(it.type)) continue;
    counts.total++;
    counts.byProduct[it.product] = (counts.byProduct[it.product] || 0) + 1;
    counts.byTypeGroup[it.typeGroup] = (counts.byTypeGroup[it.typeGroup] || 0) + 1;
    for (const s of it.subjects) counts.bySubject[s] = (counts.bySubject[s] || 0) + 1;
  }
  const paths = ext.paths.map((p) => ({ ...p, startUrl: `https://geoproof.knovay.com/${p.start}` }));
  const registry = {
    $schema: 'knovay-registry/1', generatedFrom: { extractedAt: ext.generatedAt, sources: ext.sources },
    products: cur.products, subjects: subjects.map(({ rules, extraTypes, ...s }) => s),
    synonyms: cur.synonyms, planned: (cur.plannedTopics || []).filter((p) => p.terms),
    difficultyNote: lists.$comment, counts, paths, items,
  };
  return { registry, errors, warnings };
}

// ---------------------------------------------------------------- partials
const LOGO = '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect width="64" height="64" rx="14" fill="#12305A"/><ellipse cx="32" cy="32" rx="23" ry="9" transform="rotate(-25 32 32)" fill="none" stroke="#fff" stroke-width="2.6"/><polygon points="32,19 34.55,29.45 45,32 34.55,34.55 32,45 29.45,34.55 19,32 29.45,29.45" fill="#F2B632" stroke="#12305A" stroke-width="2" stroke-linejoin="round"/><circle cx="51.95" cy="27.66" r="3.8" fill="#fff" stroke="#12305A" stroke-width="1.6"/></svg>';
const LOGO_REV = '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect width="64" height="64" rx="14" fill="#fff"/><ellipse cx="32" cy="32" rx="23" ry="9" transform="rotate(-25 32 32)" fill="none" stroke="#12305A" stroke-width="2.6"/><polygon points="32,19 34.55,29.45 45,32 34.55,34.55 32,45 29.45,34.55 19,32 29.45,29.45" fill="#F2B632" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><circle cx="51.95" cy="27.66" r="3.8" fill="#12305A" stroke="#fff" stroke-width="1.6"/></svg>';
const ICON = {
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>',
  theme: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/></svg>',
  gear: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" fill-rule="evenodd" d="M10.23 4.61 10.43 1.52h3.14l.2 3.09 2.2.91 2.34-2.04 2.21 2.21-2.04 2.34.91 2.2 3.09.2v3.14l-3.09.2-.91 2.2 2.04 2.34-2.21 2.21-2.34-2.04-2.2.91-.2 3.09h-3.14l-.2-3.09-2.2-.91-2.34 2.04-2.21-2.21 2.04-2.34-.91-2.2-3.09-.2v-3.14l3.09-.2.91-2.2-2.04-2.34 2.21-2.21 2.34 2.04zM15.7 12a3.7 3.7 0 1 0-7.4 0 3.7 3.7 0 0 0 7.4 0z"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
};
export const PRODUCT_MARK = {
  geoproof: '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect width="64" height="64" rx="14" fill="#1F6FB2"/><path d="M16 48 L48 48 L16 16 Z" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><rect x="16" y="39" width="9" height="9" fill="#F2B632"/></svg>',
  physica: '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect width="64" height="64" rx="14" fill="#6C46D6"/><path d="M14 13 H50" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/><path d="M32 13 L43 42" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><circle cx="43" cy="43" r="7.5" fill="#F2B632" stroke="#6C46D6" stroke-width="2"/></svg>',
  calculo: '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect width="64" height="64" rx="14" fill="#0E8A67"/><path d="M10 47 C22 47 26 19 54 17" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M13.3 46.8 L38.7 16.1" stroke="#F2B632" stroke-width="3.4" stroke-linecap="round"/></svg>',
  uil: '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect width="64" height="64" rx="14" fill="#F7C600"/><path d="M17 47 L41 23 L47 29 L23 53 L15 55 Z" fill="#141518"/><path d="M43.6 20.4 L46.6 17.4 L52.6 23.4 L49.6 26.4 Z" fill="#D1121F"/></svg>',
  games: '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect width="64" height="64" rx="14" fill="#A63D3D"/><rect x="14" y="14" width="16" height="16" rx="3.5" fill="#fff"/><rect x="34" y="14" width="16" height="16" rx="3.5" fill="#F2B632"/><rect x="14" y="34" width="16" height="16" rx="3.5" fill="#fff"/><rect x="34" y="34" width="16" height="16" rx="3.5" fill="#fff"/></svg>',
};
const LAB_KEYS = { GeoProof: 'geoproof', Physica: 'physica', Calculo: 'calculo', 'UIL Practice': 'uil', 'Math Games': 'games' };
export const subjectStyle = (s) => s && s.color ? ` style="--sc:${s.color}"` : '';
const LAB_LINKS = [['GeoProof', 'https://geoproof.knovay.com/'], ['Physica', 'https://physica.knovay.com/'], ['Calculo', 'https://calculo.knovay.com/'], ['UIL Practice', 'https://uil.knovay.com/'], ['Math Games', 'https://knovay.com/games/']];

export function headerHTML(current) {
  // Proposal B: a single light header. Platform navigation first; the five labs sit in a "Labs" menu
  // (and in the homepage's lab panels), so the brand appears once and products are clearly secondary.
  const nav = [['explore', '/explore/', 'Explore'], ['subjects', '/subjects/', 'Subjects'], ['paths', '/#paths', 'Guided paths'], ['teachers', '/#teachers', 'Teachers']];
  const SUB = { GeoProof: 'Geometry explorers', Physica: 'Physics experiments', Calculo: 'Calculus labs', 'UIL Practice': 'UIL contest practice', 'Math Games': 'Puzzles and games' };
  return `<header class="kv-header kv-header--single"><div class="kv-wrap">
<a class="kv-brand" href="/" aria-label="Knovay home">${LOGO}<b>Knovay</b></a>
<nav class="kv-nav" id="kv-nav" aria-label="Main">${nav.map(([k, u, n]) => `<a href="${u}"${k === current ? ' aria-current="page"' : ''}>${n}</a>`).join('')}
<div class="kv-labsmenu"><button type="button" class="kv-labsmenu-btn" aria-expanded="false" aria-controls="kv-labs-list" data-kv-disclosure>Labs<svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
<ul class="kv-labs-list" id="kv-labs-list" hidden>${LAB_LINKS.map(([n, u]) => `<li><a href="${u}">${PRODUCT_MARK[LAB_KEYS[n]]}<span><b>${n}</b><small>${SUB[n]}</small></span></a></li>`).join('')}</ul></div></nav>
<div class="kv-tools">
<a class="kv-iconbtn kv-searchbtn" href="/explore/" data-kv-search-open>${ICON.search}<span class="kv-searchbtn-text">Search simulations and topics</span><kbd aria-hidden="true">/</kbd><span class="kv-visually-hidden"> (shortcut: slash)</span></a>
<button class="kv-iconbtn" type="button" data-kv-theme title="Color theme">${ICON.theme}<span class="kv-visually-hidden" data-kv-theme-label>Color theme: match device</span></button>
<a class="kv-iconbtn kv-hide-xs" href="/settings/" title="Settings">${ICON.gear}<span class="kv-visually-hidden">Settings</span></a>
<button class="kv-iconbtn kv-menubtn" type="button" aria-expanded="false" aria-controls="kv-nav">${ICON.menu}<span class="kv-visually-hidden">Menu</span></button>
</div></div></header>`;
}

export function footerHTML(reg, year) {
  const avail = reg.subjects.filter((s) => s.status === 'available');
  return `<footer class="kv-footer"><div class="kv-wrap"><div class="kv-cols">
<div class="kv-about"><b>${LOGO_REV}Knovay</b><p>An independent educational studio building free, interactive tools for learning math and science.</p></div>
<nav aria-labelledby="kv-f-labs"><h2 id="kv-f-labs">Labs</h2><ul>${LAB_LINKS.map(([n, u]) => `<li><a href="${u}">${n}</a></li>`).join('')}</ul></nav>
<nav aria-labelledby="kv-f-subj"><h2 id="kv-f-subj">Subjects</h2><ul>${avail.slice(0, 7).map((s) => `<li><a href="/subjects/${s.slug}/">${esc(s.name)}</a></li>`).join('')}<li><a href="/subjects/">All subjects</a></li></ul></nav>
<nav aria-labelledby="kv-f-more"><h2 id="kv-f-more">More</h2><ul><li><a href="/explore/">Explore everything</a></li><li><a href="/#feedback">Feedback</a></li><li><button class="kv-linkbtn" type="button" data-kv-report>Report an issue</button></li><li><a href="/privacy.html">Privacy policy</a></li><li><a href="/settings/">Settings</a></li></ul></nav>
</div><div class="kv-legal">&copy; ${year} Knovay. All labs are free to use.</div></div></footer>`;
}

function chips(it, reg) {
  const out = [];
  const subj = reg.subjects.find((s) => s.slug === it.subjects[0]);
  if (subj) out.push(`<span class="kv-chip">${esc(subj.name)}</span>`);
  if (it.level) out.push(`<span class="kv-chip kv-level" data-level="${it.level}">${it.level}</span>`);
  else if (it.gradeLevels && it.product === 'uil') out.push(`<span class="kv-chip">${esc(it.gradeLevels[0])}</span>`);
  return out.join('');
}
export function cardHTML(it, reg, h = 'h3') {
  return `<li class="kv-card" data-product="${it.product}"><div class="kv-card-fig"><img src="${it.thumbnail}" alt="" loading="lazy" decoding="async" width="320" height="160"></div><div class="kv-card-body"><${h}><a href="${esc(it.url)}">${esc(it.title)}</a></${h}><p>${esc(it.description)}</p><div class="kv-card-meta"><span class="kv-card-product">${esc(it.productName)}</span>${chips(it, reg)}</div></div></li>`;
}

function subjectNoun(reg, slug) {
  const its = reg.items.filter((i) => i.subjects.includes(slug) && COUNTABLE.has(i.type));
  const byP = {}; its.forEach((i) => { byP[i.product] = (byP[i.product] || 0) + 1; });
  const parts = Object.entries(byP).sort((a, b) => b[1] - a[1]).map(([p, n]) => plural(n, reg.products[p].noun));
  return { n: its.length, text: parts.join(' and '), items: its };
}
const REP = { geometry: 'geoproof/inscribed-angle', trigonometry: 'geoproof/law-of-cosines', calculus: 'calculo/area-riemann', 'number-and-algebra': 'games/24',
  'logic-and-strategy': 'games/hanoi', 'probability-and-statistics': 'games/doors', mechanics: 'physica/projectile', 'waves-and-optics': 'physica/double-slit',
  'electricity-and-magnetism': 'physica/coulomb', 'thermal-physics': 'physica/carnot', fluids: 'physica/bernoulli', 'modern-physics': 'physica/photoelectric' };
export function subjectIndexHTML(reg, headingLevel = 'h3') {
  // Proposal B: three columns of subject rows, each with its own colour rule and a larger preview.
  const groups = uniq(reg.subjects.map((s) => s.group));
  return `<div class="kv-subjects">${groups.map((g) => {
    const subs = reg.subjects.filter((s) => s.group === g);
    return `<section class="kv-subject-group" aria-label="${esc(g)}"><${headingLevel}>${esc(g)}</${headingLevel}><ul class="kv-subject-list">${subs.map((s) => {
      if (s.status !== 'available') return `<li class="kv-subject kv-subject--planned"${subjectStyle(s)}><span class="kv-subject-fig" aria-hidden="true"></span><span class="kv-subject-name">${esc(s.name)}</span><span class="kv-count">Planned</span><p>Not available yet.</p></li>`;
      const info = subjectNoun(reg, s.slug);
      const rep = reg.items.find((i) => i.id === REP[s.slug]) || info.items[0];
      return `<li class="kv-subject"${subjectStyle(s)}><span class="kv-subject-fig"><img src="${rep.thumbnail}" alt="" loading="lazy" width="320" height="160"></span><a href="/subjects/${s.slug}/">${esc(s.name)}</a><span class="kv-count">${info.n}</span><p>${esc(info.text)}</p></li>`;
    }).join('')}</ul></section>`;
  }).join('')}</div>`;
}

export function labPanelsHTML(reg) {
  const EX = { geoproof: ['geoproof/pythagorean-theorem', 'geoproof/inscribed-angle', 'geoproof/euler-line'], physica: ['physica/projectile', 'physica/double-slit', 'physica/circuit'],
    calculo: ['calculo/area-riemann', 'calculo/derivative-tangent', 'calculo/taylor-series'], games: ['games/24', 'games/doors', 'games/hanoi'], uil: ['uil/number-sense', 'uil/mathematics', 'uil/calculator-applications'] };
  return `<ul class="kv-labpanels">${PRODUCT_ORDER.map((p) => {
    const pr = reg.products[p], n = reg.counts.byProduct[p] || 0;
    return `<li class="kv-labpanel" data-product="${p}"><a class="kv-labpanel-main" href="${pr.home}">${PRODUCT_MARK[p]}<h3>${esc(pr.name)}</h3><span class="kv-labpanel-count">${plural(n, pr.noun)}</span><p>${esc(pr.blurb)}</p></a><ul class="kv-labpanel-ex" aria-label="Examples in ${esc(pr.name)}">${EX[p].map((id) => reg.items.find((i) => i.id === id)).filter(Boolean).map((it) => `<li><a href="${esc(it.url)}">${esc(it.title.replace(/^UIL /, ''))}</a></li>`).join('')}</ul></li>`;
  }).join('')}</ul>`;
}

function pathsHTML(reg) {
  return `<ol class="kv-paths">${reg.paths.map((p) => `<li class="kv-path"><h3>${esc(p.title)} <small>${p.steps.length} explorers</small></h3><p>${esc(p.blurb)}</p><ol class="kv-route" aria-label="Steps in ${esc(p.title)}">${p.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol><div class="kv-path-actions"><a href="${esc(p.startUrl)}">Start with ${esc(p.steps[0])}</a></div></li>`).join('')}</ol>`;
}

function catalogHTML(reg) {
  const c = reg.counts;
  const rows = PRODUCT_ORDER.map((p) => {
    const pr = reg.products[p]; const n = c.byProduct[p] || 0;
    const subs = uniq(reg.items.filter((i) => i.product === p && COUNTABLE.has(i.type)).flatMap((i) => i.subjects)).map((s) => reg.subjects.find((x) => x.slug === s)?.name).filter(Boolean);
    return `<tr data-product="${p}"><th scope="row"><a href="${pr.home}">${esc(pr.name)}</a></th><td class="kv-hide-sm">${esc(pr.blurb)}</td><td class="kv-hide-sm">${esc(subs.slice(0, 4).join(', '))}${subs.length > 4 ? ', …' : ''}</td><td class="kv-n">${plural(n, pr.noun)}</td></tr>`;
  }).join('');
  return `<table class="kv-table"><thead><tr><th scope="col">Lab</th><th scope="col" class="kv-hide-sm">What it is</th><th scope="col" class="kv-hide-sm">Subjects</th><th scope="col" class="kv-n">Count</th></tr></thead><tbody>${rows}</tbody><tfoot><tr><th scope="row">Total</th><td class="kv-hide-sm"></td><td class="kv-hide-sm"></td><td class="kv-n">${c.total.toLocaleString('en-US')}</td></tr></tfoot><caption>Counted from the content registry each time the site is built, so these numbers match what the labs actually contain.</caption></table>`;
}

// ---------------------------------------------------------------- documents
const KV_DARK = '<script>/*kv-dark*/(function(){try{var m=document.cookie.match(/(?:^|;\\s*)kv_look=([^;]*)/),v=m?decodeURIComponent(m[1]).split("-"):[],t=v[0],h=document.documentElement,q=window.matchMedia&&matchMedia("(prefers-color-scheme: dark)");if(t==="light"||t==="dark")h.setAttribute("data-theme",t);function f(){if(t==="dark"||(t!=="light"&&q&&q.matches))h.setAttribute("data-dark","");else h.removeAttribute("data-dark");}f();if(q&&q.addEventListener)q.addEventListener("change",f);var z=+v[1];if(z>100&&z<=150)h.style.zoom=z/100;}catch(e){}})();</script>';
const hashOf = (p) => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, p))).digest('hex').slice(0, 10);
export function assetUrl(p) { return `/${p}?v=${hashOf(p)}`; }
export function headAssets(home = false) {
  return `<link rel="preload" href="/assets/kv/fonts/source-sans-3-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/kv/fonts/source-serif-4-600.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${assetUrl('assets/kv/kv.css')}">${home ? `\n<link rel="stylesheet" href="${assetUrl('assets/kv/home.css')}">` : ''}
<link rel="icon" href="/logo.svg" type="image/svg+xml">`;
}

function pageShell({ title, description, canonical, current, body, jsonld = [], scripts = [], reg, year, ogImage = `${SITE}/og-image.png` }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
${KV_DARK}
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
<meta name="theme-color" content="#12305A">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Knovay">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
${headAssets()}
${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
</head>
<body>
<a class="kv-skip" href="#main">Skip to content</a>
${headerHTML(current)}
<main id="main">
${body}
</main>
${footerHTML(reg, year)}
<script src="${assetUrl('assets/kv/kv-search.js')}" defer></script>
<script src="${assetUrl('assets/kv/kv-ui.js')}" defer></script>
<script src="${assetUrl('assets/kv/kv-feedback.js')}" defer></script>
${scripts.map((s) => `<script src="${assetUrl(s)}" defer></script>`).join('\n')}
</body>
</html>
`;
}
const crumbsLD = (trail) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: trail.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url })) });
const crumbsHTML = (trail) => `<nav class="kv-crumbs" aria-label="Breadcrumb"><ol>${trail.map(([n, u], i) => i === trail.length - 1 ? `<li><span aria-current="page">${esc(n)}</span></li>` : `<li><a href="${u.replace(SITE, '')}">${esc(n)}</a></li>`).join('')}</ol></nav>`;

function subjectPage(reg, s, year) {
  const info = subjectNoun(reg, s.slug);
  const url = `${SITE}/subjects/${s.slug}/`;
  const topics = [];
  for (const it of info.items) { let t = topics.find((x) => x.name === (it.topic || 'More')); if (!t) topics.push(t = { name: it.topic || 'More', items: [] }); t.items.push(it); }
  const extras = reg.items.filter((i) => i.subjects.includes(s.slug) && !COUNTABLE.has(i.type));
  const products = uniq(info.items.map((i) => i.product));
  const related = reg.subjects.filter((x) => x.group === s.group && x.slug !== s.slug && x.status === 'available');
  const trail = [['Knovay', `${SITE}/`], ['Subjects', `${SITE}/subjects/`], [s.name, url]];
  const kind = s.group === 'Physics' ? 'physics simulations' : s.slug === 'academic-competitions' ? 'UIL contests to practice' : products.length === 1 && products[0] === 'games' ? 'math games' : `interactive ${reg.products[products[0]].noun[1]}`;
  const body = `<div class="kv-pagehead"><div class="kv-wrap">${crumbsHTML(trail)}<h1>${esc(s.name)}</h1><p>${esc(s.intro)}</p><p class="kv-muted">${esc(info.text)} from ${products.map((p) => `<a href="${reg.products[p].home}">${esc(reg.products[p].name)}</a>`).join(' and ')}.</p></div></div>
<div class="kv-section"><div class="kv-wrap">
${topics.map((t) => {
    const heading = topics.length === 1 ? `All ${info.text}` : t.name;   // a lone topic usually repeats the subject name
    return `<section class="kv-topic" aria-labelledby="t-${slugify(t.name)}"><h2 id="t-${slugify(t.name)}">${esc(heading)} ${topics.length === 1 ? '' : `<small>${t.items.length}</small>`}</h2><ul class="kv-cards">${t.items.map((it) => cardHTML(it, reg)).join('')}</ul></section>`;
  }).join('\n')}
${extras.length ? `<section class="kv-topic" aria-labelledby="t-more"><h2 id="t-more">Practice and guides</h2><ul class="kv-cards">${extras.map((it) => cardHTML(it, reg)).join('')}</ul></section>` : ''}
${related.length ? `<section class="kv-topic" aria-labelledby="t-related"><h2 id="t-related">Related subjects</h2><p>${related.map((r) => `<a href="/subjects/${r.slug}/">${esc(r.name)}</a>`).join(', ')}, or <a href="/explore/">search everything on Knovay</a>.</p></section>` : ''}
</div></div>`;
  const desc = `${info.n} free ${kind} for ${s.name.toLowerCase()}: ${s.intro.split('. ')[0].replace(/\.$/, '')}. Runs in the browser, no account needed.`;
  return pageShell({ reg, year, title: `${s.name}: ${info.n} ${kind} | Knovay`, description: desc.slice(0, 300), canonical: url, current: 'subjects', body,
    jsonld: [crumbsLD(trail), { '@context': 'https://schema.org', '@type': 'CollectionPage', name: `${s.name} on Knovay`, url, isPartOf: { '@type': 'WebSite', name: 'Knovay', url: `${SITE}/` },
      mainEntity: { '@type': 'ItemList', numberOfItems: info.n, itemListElement: info.items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, url: it.url, name: it.title })) } }] });
}
function slugify(s) { return String(s).toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

function subjectsIndexPage(reg, year) {
  const url = `${SITE}/subjects/`;
  const trail = [['Knovay', `${SITE}/`], ['Subjects', url]];
  const body = `<div class="kv-pagehead"><div class="kv-wrap">${crumbsHTML(trail)}<h1>Subjects</h1><p>Every Knovay simulation, game and contest, sorted by what it teaches. ${reg.counts.total.toLocaleString('en-US')} resources in ${reg.subjects.filter((s) => s.status === 'available').length} subjects, with more subjects planned.</p></div></div>
<div class="kv-section"><div class="kv-wrap">${subjectIndexHTML(reg, 'h2')}</div></div>`;
  return pageShell({ reg, year, title: 'Subjects: math, physics and competition practice | Knovay', description: `Browse ${reg.counts.total} free interactive math and science resources by subject: geometry, calculus, mechanics, optics, electricity and magnetism, probability and UIL contest practice.`, canonical: url, current: 'subjects', body, jsonld: [crumbsLD(trail)] });
}

function explorePage(reg, year) {
  const url = `${SITE}/explore/`;
  const trail = [['Knovay', `${SITE}/`], ['Explore', url]];
  const avail = reg.subjects.filter((s) => s.status === 'available');
  const byGroup = Object.entries(TYPE_GROUP_LABEL);
  const items = reg.items;
  const body = `<div class="kv-pagehead"><div class="kv-wrap">${crumbsHTML(trail)}<h1>Explore Knovay</h1><p>Search and filter all ${reg.counts.total.toLocaleString('en-US')} simulations, games and contests across every Knovay lab.</p></div></div>
<div class="kv-section"><div class="kv-wrap">
<form class="kv-explore-form" action="/explore/" method="get" role="search" data-kv-explore>
<div class="kv-search" style="max-width:720px;margin-bottom:24px"><label class="kv-visually-hidden" for="kv-q">Search Knovay</label><div class="kv-search-box">${ICON.search}<input id="kv-q" name="q" type="search" autocomplete="off" spellcheck="false" placeholder="Try “Pythagorean theorem”, “electric field” or “Number Sense”"><button class="kv-btn kv-btn--primary" type="submit">Search</button></div></div>
<div class="kv-filters">
<div class="kv-field"><label for="kv-f-subject">Subject</label><select class="kv-select" id="kv-f-subject" name="subject"><option value="">All subjects</option>${uniq(avail.map((s) => s.group)).map((g) => `<optgroup label="${esc(g)}">${avail.filter((s) => s.group === g).map((s) => `<option value="${s.slug}">${esc(s.name)}</option>`).join('')}</optgroup>`).join('')}</select></div>
<fieldset><legend>Lab</legend>${[['', 'All'], ...PRODUCT_ORDER.map((p) => [p, reg.products[p].name])].map(([v, n]) => `<label class="kv-toggle"><input type="radio" name="product" value="${v}"${v === '' ? ' checked' : ''}><span>${esc(n)}</span></label>`).join('')}</fieldset>
<fieldset><legend>Kind</legend>${[['', 'All'], ...byGroup].map(([v, n]) => `<label class="kv-toggle"><input type="radio" name="type" value="${v}"${v === '' ? ' checked' : ''}><span>${esc(n)}</span></label>`).join('')}</fieldset>
<fieldset><legend>Level</legend>${[['', 'Any'], ['Introductory', 'Introductory'], ['Intermediate', 'Intermediate'], ['Advanced', 'Advanced']].map(([v, n]) => `<label class="kv-toggle"><input type="radio" name="level" value="${v}"${v === '' ? ' checked' : ''}><span>${n}</span></label>`).join('')}</fieldset>
</div>
<noscript><p class="kv-notice" style="margin-top:16px">Filtering needs JavaScript. Everything is listed below, and the <a href="/subjects/">subject pages</a> group it by topic.</p></noscript>
</form>
<div class="kv-explore-status" aria-live="polite" data-kv-status style="margin:28px 0 16px;color:var(--kv-text-2)">Showing all ${reg.counts.total + reg.items.filter((i) => !COUNTABLE.has(i.type)).length} resources.</div>
<div data-kv-planned></div>
<ul class="kv-cards" data-kv-results>${items.map((it) => cardHTML(it, reg, 'h2')).join('')}</ul>
<div data-kv-related></div>
<p class="kv-muted" style="margin-top:32px;font-size:var(--kv-fs-sm)">Levels on simulations are a first editorial pass and may change.</p>
</div></div>`;
  return pageShell({ reg, year, title: 'Explore all simulations, games and contests | Knovay', description: `Search ${reg.counts.total} free interactive math and science resources by name, concept, subject, lab and level: GeoProof, Physica, Calculo, Math Games and UIL Practice.`, canonical: url, current: 'explore', body, jsonld: [crumbsLD(trail)], scripts: ['assets/kv/explore.js'] });
}

function sitemap(reg, date) {
  const urls = ['/', '/explore/', '/subjects/', ...reg.subjects.filter((s) => s.status === 'available').map((s) => `/subjects/${s.slug}/`), '/games/', '/privacy.html'];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${date}</lastmod></url>`).join('\n')}\n</urlset>\n`;
}

// ---------------------------------------------------------------- homepage regions
export function fillRegions(html, regions) {
  const missing = [];
  for (const [name, content] of Object.entries(regions)) {
    const re = new RegExp(`(<!--kv:${name}-->)[\\s\\S]*?(<!--/kv:${name}-->)`);
    if (!re.test(html)) { missing.push(name); continue; }
    html = html.replace(re, (_, a, b) => `${a}${content}${b}`);
  }
  return { html, missing };
}

function homeRegions(reg, year) {
  const featured = readJSON('data/curation.json').featured.map((id) => reg.items.find((i) => i.id === id));
  const c = reg.counts;
  const sims = c.byTypeGroup.simulation || 0;
  return {
    head: headAssets(true),
    header: headerHTML('home'),
    footer: footerHTML(reg, year),
    'hero-count': `${c.total.toLocaleString('en-US')}`,
    'hero-summary': `${sims} simulations, ${c.byProduct.games || 0} math games and ${c.byProduct.uil || 0} UIL contest categories`,
    subjects: subjectIndexHTML(reg),
    labs: labPanelsHTML(reg),
    'labs-total': `${sims} simulations, ${c.byProduct.games || 0} math games and ${c.byProduct.uil || 0} UIL contest categories, plus ${reg.items.length - c.total} supporting pages such as quizzes, guided paths and the daily challenge.`,
    featured: `<ul class="kv-cards">${featured.slice(0, 6).map((it) => cardHTML(it, reg)).join('')}</ul>`,
    paths: pathsHTML(reg),
    catalog: catalogHTML(reg),
    scripts: ['kv-math.js', 'kv-search.js', 'kv-ui.js', 'hero-lab.js', 'kv-feedback.js'].map((f) => `<script src="${assetUrl('assets/kv/' + f)}" defer></script>`).join('\n'),
    jsonld: `<script type="application/ld+json">${JSON.stringify([
      { '@context': 'https://schema.org', '@type': 'Organization', name: 'Knovay', url: `${SITE}/`, logo: `${SITE}/logo.svg`, description: 'An independent educational studio building free, interactive tools for learning math and science.', brand: PRODUCT_ORDER.map((p) => reg.products[p].name) },
      { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Knovay', url: `${SITE}/`, potentialAction: { '@type': 'SearchAction', target: `${SITE}/explore/?q={search_term_string}`, 'query-input': 'required name=search_term_string' } },
    ])}</script>`,
  };
}

// ---------------------------------------------------------------- main
function writeIfChanged(rel, content) {
  const fp = path.join(ROOT, rel); fs.mkdirSync(path.dirname(fp), { recursive: true });
  if (fs.existsSync(fp) && fs.readFileSync(fp, 'utf8') === content) return false;
  fs.writeFileSync(fp, content); return true;
}
function main() {
  const ext = readJSON('data/extracted.json');
  const cur = readJSON('data/curation.json');
  const { registry, errors, warnings } = buildRegistry(ext, cur);
  warnings.forEach((w) => console.warn('warning:', w));
  if (errors.length) { errors.forEach((e) => console.error('error:', e)); console.error(`${errors.length} registry error(s); nothing written.`); process.exit(1); }
  console.log(`registry ok: ${registry.items.length} items, ${registry.counts.total} counted, ${warnings.length} warning(s)`);
  if (CHECK_ONLY) return;
  const date = ext.generatedAt.slice(0, 10), year = date.slice(0, 4);
  const out = [];
  const regJSON = '{\n' + Object.entries(registry).map(([k, v]) => k === 'items'
    ? ` "items": [\n${v.map((i) => '  ' + JSON.stringify(i)).join(',\n')}\n ]`
    : ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n';
  if (writeIfChanged('data/registry.json', regJSON)) out.push('data/registry.json');
  for (const s of registry.subjects.filter((s) => s.status === 'available')) if (writeIfChanged(`subjects/${s.slug}/index.html`, subjectPage(registry, s, year))) out.push(`subjects/${s.slug}/`);
  if (writeIfChanged('subjects/index.html', subjectsIndexPage(registry, year))) out.push('subjects/');
  if (writeIfChanged('explore/index.html', explorePage(registry, year))) out.push('explore/');
  if (writeIfChanged('sitemap.xml', sitemap(registry, date))) out.push('sitemap.xml');
  const { html, missing } = fillRegions(read('index.html'), homeRegions(registry, year));
  const REQUIRED = ['head', 'header', 'footer', 'scripts', 'jsonld'];
  const missingRequired = missing.filter((m) => REQUIRED.includes(m));
  if (missingRequired.length) { console.error('index.html is missing regions:', missingRequired.join(', ')); process.exit(1); }
  if (writeIfChanged('index.html', html)) out.push('index.html');
  console.log(out.length ? 'wrote ' + out.join(', ') : 'no changes');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main();
