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
//   - learn/index.html, learn/<lesson>/index.html  (guided lessons from content/lessons/*.json, Milestone 2A)
// Usage: node tools/build.mjs [--check]   (--check validates and fails on errors without writing files)
import fs from 'node:fs';
import { studyData, studyPages, coursePaths, lessonsIntro } from './study.mjs';
import { atlasSections } from './atlas.mjs';
import { attachLab } from './atlas-labs.mjs';
import { languageHead, standalone, attachLanguage } from './languages.mjs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { validateLesson, STAGE_LABELS } from '../assets/kv/learn/schema.js';
import { lessonHTML, inline as lessonInline } from '../assets/kv/learn/render.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://knovay.com';
const CHECK_ONLY = process.argv.includes('--check');
// --verify: build everything in memory and fail if any generated file on disk is out of date (CI uses this to
// catch hand edits to generated pages and forgotten rebuilds). Nothing is written.
const VERIFY = process.argv.includes('--verify');
const stale = [];
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const readJSON = (p) => JSON.parse(read(p));

export const TYPE_GROUP = { simulation: 'simulation', overview: 'guide', game: 'game', challenge: 'game', practice: 'practice', quiz: 'practice', tool: 'practice', 'pathway-index': 'guide', lesson: 'guide' };
export const TYPE_GROUP_LABEL = { simulation: 'Simulations', game: 'Games', practice: 'Contest practice', guide: 'Guided lessons and paths' };
const COUNTABLE = new Set(['simulation', 'game', 'practice']);   // item types that count toward subject and product totals (not quizzes, tools or guides)
const EXTRA_TITLES = { 'geoproof/quiz': 'Geometry quiz', 'geoproof/paths': 'Guided geometry paths', 'calculo/quiz': 'Calculus practice quiz',
  'uil/search': 'Search every UIL question', 'uil/coach': 'UIL coach view', 'games/daily': 'Daily challenge' };
const PRODUCT_ORDER = ['geoproof', 'physica', 'calculo', 'linear-algebra', 'games', 'uil'];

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
    if (x.level) level = x.level;   // items described in content/ (the linear algebra lab) carry their own level
    let gradeLevels = level ? cur.levelGrades[level] : null;
    if (x.product === 'uil' && type === 'practice') {
      const m = x.title.match(/\(grades? ([^)]+)\)/i);
      gradeLevels = m ? [`Grades ${m[1]}`] : ['High school'];
    }
    // Search words from the hub card that the title does not already carry, plus curated keywords.
    const titleWords = new Set(String(title).toLowerCase().split(/[^a-z0-9]+/));
    const fromHub = uniq(String(x.words || '').toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !titleWords.has(w) && !String(description).toLowerCase().includes(w)));
    const keywords = uniq([...(cur.keywords[id] || []), ...(x.keywords || []), ...fromHub]);
    const thumb = x.thumbnail || `/assets/kv/thumbs/${x.product}/mark.svg`;
    return {
      id, title, product: x.product, productName: cur.products[x.product].name, type, typeGroup,
      subjects: uniq(subj), topic: x.section || null, level, gradeLevels, description, summary, keywords,
      url: x.url, thumbnail: thumb, status: 'published',
      source: x.source || { repo: x.product === 'games' ? 'knovay' : x.product, file: x.product === 'games' ? 'games/index.html' + x.file : x.file },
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
  'linear-algebra': '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect width="64" height="64" rx="14" fill="#5A7A0A"/><path d="M14 48 L36 40 L50 14 L28 22 Z" fill="#fff" fill-opacity=".22" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/><path d="M14 48 L36 40" stroke="#F2B632" stroke-width="5" stroke-linecap="round"/><path d="M14 48 L28 22" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>',
  games: '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect width="64" height="64" rx="14" fill="#A63D3D"/><rect x="14" y="14" width="16" height="16" rx="3.5" fill="#fff"/><rect x="34" y="14" width="16" height="16" rx="3.5" fill="#F2B632"/><rect x="14" y="34" width="16" height="16" rx="3.5" fill="#fff"/><rect x="34" y="34" width="16" height="16" rx="3.5" fill="#fff"/></svg>',
};
// The linear algebra lab's name in menus comes from its data (content/linear-algebra/lab.json: menuName, else name),
// so a change of public name is a data change (tools/rename-lab.mjs); its URLs never change.
const LA_DATA = JSON.parse(read('content/linear-algebra/lab.json')), LA_MENU = LA_DATA.menuName || LA_DATA.name;
const LAB_KEYS = { GeoProof: 'geoproof', Physica: 'physica', Calculo: 'calculo', [LA_MENU]: 'linear-algebra', 'UIL Practice': 'uil', 'Math Games': 'games' };
const LAB_SUB = { GeoProof: 'Geometry explorers', Physica: 'Physics experiments', Calculo: 'Calculus labs', [LA_MENU]: 'Linear algebra laboratory', 'UIL Practice': 'UIL contest practice', 'Math Games': 'Puzzles and games' };
export const subjectStyle = (s) => {
  if (!s || !s.color) return '';
  const colors = {geometry:'#205aa5',trigonometry:'#205aa5',calculus:'#08684f','linear-algebra':'#00686c',
    'multivariable-calculus':'#6642af','differential-equations':'#08684f','academic-competitions':'#514ba6'};
  const color = colors[s.slug] || (s.group === 'Physics' ? '#985000' : '#a63d3d');
  return ` style="--sc:${color}"`;
};
const CHEVRON = '<svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const LAB_LINKS = [['GeoProof', 'https://geoproof.knovay.com/'], ['Physica', 'https://physica.knovay.com/'], ['Calculo', 'https://calculo.knovay.com/'], [LA_MENU, 'https://knovay.com/linear-algebra/'], ['UIL Practice', 'https://uil.knovay.com/'], ['Math Games', 'https://knovay.com/games/']];

export function headerHTML(current) {
  // The same landmarks serve the Atlas rail, compact header and phone menu.
  // Lab pages keep their own slim navy "Knovay labs" strip (shared/kv-strip/), with the same labs in the same order.
  const menu = LAB_LINKS.flatMap(([n, url]) => {
    const product = LAB_KEYS[n];
    const children = LABS.filter(l => isPublic(l) && l.product === product && l.pages.panel);
    return [[n, url, PRODUCT_MARK[product], LAB_SUB[n]], ...children.map(l =>
      [l.name, SITE + l.path, l.pages.panel.icon ? read(l.pages.panel.icon).trim() : PRODUCT_MARK[product], l.pages.panel.kind])];
  });
  const nav = [
    ['home', '/', 'Home'], ['explore', '/explore/', 'Explore'], ['learn', '/learn/', 'Learn'],
    ['dashboard', '/dashboard/', 'Dashboard'], ['notebook', '/notebook/', 'My notebook'], ['subjects', '/subjects/', 'Subjects'],
    ['courses', '/courses/', 'Courses'], ['teachers', '/teachers/', 'Teachers']
  ];
  const link = ([k, u, n]) => `<a href="${u}"${k === current ? ' aria-current="page"' : ''}>${n}</a>`;
  return `<header class="kv-header kv-header--platform"><div class="kv-wrap">
<a class="kv-brand" href="/" aria-label="Knovay home">${LOGO_REV}<b>Knovay</b></a>
<nav class="kv-nav" id="kv-nav" aria-label="Main">${nav.map(link).join('')}<div class="kv-labsmenu"><button type="button" class="kv-labsmenu-btn" aria-expanded="false" aria-controls="kv-labs-list" data-kv-disclosure>Labs${CHEVRON}</button><ul class="kv-labs-list" id="kv-labs-list" hidden>${menu.map(([n, u, icon, caption]) => `<li><a href="${u}">${icon}<span><b>${esc(n)}</b><small>${esc(caption)}</small></span></a></li>`).join('')}</ul></div>${link(['about', '/about/', 'About'])}<a class="kv-show-xs" href="/settings/">Settings</a><a class="kv-mobile-paths" href="/#paths">Guided paths</a></nav>
<div class="kv-tools">
<a class="kv-iconbtn kv-searchbtn" href="/explore/" data-kv-search-open>${ICON.search}<span class="kv-searchbtn-text">Search Knovay</span><kbd aria-hidden="true">/</kbd><span class="kv-visually-hidden"> (shortcut: slash)</span></a>
<button class="kv-iconbtn" type="button" data-kv-theme title="Color theme">${ICON.theme}<span class="kv-visually-hidden" data-kv-theme-label>Color theme: match device</span></button>
<a class="kv-iconbtn kv-hide-xs" href="/settings/" title="Settings">${ICON.gear}<span class="kv-visually-hidden">Settings</span></a>
<button class="kv-iconbtn kv-menubtn" type="button" aria-expanded="false" aria-controls="kv-nav">${ICON.menu}<span class="kv-visually-hidden">Menu</span></button>
</div></div></header>`;
}

export function footerHTML(reg, year) {
  const avail = reg.subjects.filter((s) => s.status === 'available');
  return `<footer class="kv-footer"><div class="kv-wrap"><div class="kv-cols">
<div class="kv-about"><b>${LOGO_REV}Knovay</b><p>An independent educational platform building free, interactive tools for learning mathematics and science.</p></div>
<nav aria-labelledby="kv-f-labs"><h2 id="kv-f-labs">Labs</h2><ul>${LAB_LINKS.map(([n, u]) => `<li><a href="${u}">${n}</a></li>`).join('')}<li><a href="/explore/">Search all labs</a></li></ul></nav>
<nav aria-labelledby="kv-f-subj"><h2 id="kv-f-subj">Subjects</h2><ul>${avail.slice(0, 6).map((s) => `<li><a href="/subjects/${s.slug}/">${esc(s.name)}</a></li>`).join('')}<li><a href="/subjects/">All subjects</a></li></ul></nav>
<nav aria-labelledby="kv-f-more"><h2 id="kv-f-more">Knovay</h2><ul><li><a href="/about/">About</a></li><li><a href="/about/technology/">How it's built</a></li><li><a href="/teachers/">For teachers</a></li><li><a href="/learn/">Guided lessons</a></li><li><a href="/notebook/">My notebook</a></li><li><a href="/#feedback">Feedback</a></li><li><button class="kv-linkbtn" type="button" data-kv-report>Report an issue</button></li><li><a href="/privacy.html">Privacy policy</a></li><li><a href="/settings/">Settings</a></li></ul></nav>
</div><div class="kv-legal">&copy; ${year} Knovay. Free to use, no account needed.</div></div></footer>`;
}

function studyLink(it) {
  return it.type === 'simulation' ? '<a class="ks-study-link" href="/study/?lab=' + esc(it.id) + '&amp;mode=learn" aria-label="Study ' + esc(it.title) + '">Study ↗</a>' : '';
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
  return `<li class="kv-card" data-product="${it.product}"><div class="kv-card-fig"><img src="${it.thumbnail}" alt="" loading="lazy" decoding="async" width="320" height="160"></div><div class="kv-card-body"><${h}><a href="${esc(it.url)}">${esc(it.title)}</a></${h}><p>${esc(it.description)}</p><div class="kv-card-meta"><span class="kv-card-product">${esc(it.productName)}</span>${chips(it, reg)}${studyLink(it)}</div></div></li>`;
}

function subjectNoun(reg, slug) {
  const its = reg.items.filter((i) => i.subjects.includes(slug) && COUNTABLE.has(i.type));
  const byP = {}; its.forEach((i) => { byP[i.product] = (byP[i.product] || 0) + 1; });
  const parts = Object.entries(byP).sort((a, b) => b[1] - a[1]).map(([p, n]) => plural(n, reg.products[p].noun));
  return { n: its.length, text: parts.join(' and '), items: its };
}
const REP = { geometry: 'geoproof/inscribed-angle', trigonometry: 'geoproof/law-of-cosines', calculus: 'calculo/area-riemann', 'number-and-algebra': 'games/24',
  'logic-and-strategy': 'games/hanoi', 'probability-and-statistics': 'games/doors', mechanics: 'physica/projectile', 'waves-and-optics': 'physica/double-slit',
  'electricity-and-magnetism': 'physica/coulomb', 'thermal-physics': 'physica/carnot', fluids: 'physica/bernoulli', 'modern-physics': 'physica/photoelectric',
  'linear-algebra': 'linear-algebra/matrix-transformations' };
export function subjectIndexHTML(reg, headingLevel = 'h3') {
  // Proposal C (from A): colour-coded tiles grouped by Mathematics, Physics and Academic competitions, each with a
  // preview from a real resource and the count taken from the registry. Planned subjects are listed separately
  // under "Coming next" and are not shown as tiles you could click.
  const groups = uniq(reg.subjects.filter((s) => s.status === 'available').map((s) => s.group));
  const planned = reg.subjects.filter((s) => s.status !== 'available');
  return `<div class="kv-tilegroups">${groups.map((g) => {
    const subs = reg.subjects.filter((s) => s.group === g && s.status === 'available');
    return `<section class="kv-tilegroup" aria-label="${esc(g)}"><${headingLevel}>${esc(g)}</${headingLevel}><ul class="kv-tiles">${subs.map((s) => {
      const info = subjectNoun(reg, s.slug);
      const rep = reg.items.find((i) => i.id === REP[s.slug]) || info.items[0];
      return `<li class="kv-tile"${subjectStyle(s)}><a href="/subjects/${s.slug}/"><span class="kv-tile-fig"><img src="${rep.thumbnail}" alt="" loading="lazy" decoding="async" width="320" height="160"></span><span class="kv-tile-name">${esc(s.tileName || s.name)}</span><span class="kv-tile-count">${esc(info.text)}</span></a></li>`;
    }).join('')}</ul></section>`;
  }).join('')}${planned.length ? `<p class="kv-coming"><b>Coming next:</b> ${planned.map((s) => esc(s.name)).join(' and ')}. Not available yet.</p>` : ''}</div>`;
}

// A published lab that lives inside a product (Calculo 3D, part of Calculo, at knovay.com/calculo-3d/) gets its own
// card after its product's (Milestone 3B.1): its mark, its stage, its explorers and guided activities counted from the
// registry and the lessons, its introduction and three of its flagships. Its product's card then names what each covers.
function subLabPanels(reg, p, labs, lessons) {
  const home = reg.products[p].home;
  return labs.filter((l) => isPublic(l) && l.product === p && `${SITE}${l.path}` !== home && l.pages.panel).map((l) => {
    const P = l.pages.panel, url = `${SITE}${l.path}`, n = reg.items.filter((it) => it.product === p && COUNTABLE.has(it.type) && it.url.startsWith(url)).length;
    const acts = lessons.filter((x) => x.lab === l.dir).length, word = P.activityWord || ['guided activity', 'guided activities'];
    const ex = (P.examples || []).map((slug) => l.explorers.find((e) => e.slug === slug)).filter(Boolean);
    const mark = P.icon ? read(P.icon).trim() : PRODUCT_MARK[p];
    return `<li class="kv-labpanel kv-labpanel--sub" data-lab="${l.dir}"><a class="kv-labpanel-main" href="${url}">${mark}<p class="kv-labpanel-kind">${esc(P.kind)}${l.stage ? ` <span class="kv-labpanel-stage">${esc(l.stage)}</span>` : ''}</p><h3>${esc(l.name)}</h3><span class="kv-labpanel-count">${plural(n, l.noun || ['explorer', 'explorers'])}${acts ? ` and ${plural(acts, word)}` : ''}</span><p>${esc(P.intro || l.intro)}</p></a><ul class="kv-labpanel-ex" aria-label="Examples from ${esc(l.name)}">${ex.map((e) => `<li><a href="${url}${e.slug}/">${esc(e.title)}</a></li>`).join('')}</ul></li>`;
  });
}
export function labPanelsHTML(reg, cur, labs = LABS, lessons = LESSONS) {
  // Proposal C (from B): one coloured panel per lab, with its count from the registry, what it is, and two or
  // three representative resources, all visible (no carousel).
  return `<ul class="kv-labpanels">${PRODUCT_ORDER.map((p) => {
    const subs = reg.products[p] ? subLabPanels(reg, p, labs || [], lessons || []) : [];
    return panelHTML(p, subs.length ? (labs || []).find((l) => isPublic(l) && l.product === p && l.pages.panel && l.pages.panel.parentKind).pages.panel.parentKind : null) + subs.join('');
  }).join('')}</ul>`;
  function panelHTML(p, kind) {
    // what lives at the panel's address (the same numbers as before for every lab; Calculo 3D, part of Calculo but
    // at knovay.com/calculo-3d/, has its own card, hub, subject tile and search entries, and is in the site's totals)
    const pr = reg.products[p], n = reg.items.filter((it) => it.product === p && COUNTABLE.has(it.type) && it.url.startsWith(pr.home)).length;
    const ex = (cur.labExamples[p] || []).map((id) => reg.items.find((i) => i.id === id)).filter(Boolean);
    return `<li class="kv-labpanel" data-product="${p}"><a class="kv-labpanel-main" href="${pr.home}">${PRODUCT_MARK[p]}${kind ? `<p class="kv-labpanel-kind">${esc(kind)}</p>` : ''}<h3>${esc(pr.name)}</h3><span class="kv-labpanel-count">${plural(n, pr.noun)}</span><p>${esc(pr.blurb)}</p></a><ul class="kv-labpanel-ex" aria-label="Examples from ${esc(pr.name)}">${ex.map((it) => `<li><a href="${esc(it.url)}">${esc(it.title.replace(/^UIL /, ''))}</a></li>`).join('')}</ul></li>`;
  }
}

export function flagshipsHTML(reg, cur) {
  return `<ul class="kv-flagships">${cur.flagships.map((f) => {
    const it = reg.items.find((i) => i.id === f.id);
    const subj = reg.subjects.find((s) => s.slug === it.subjects[0]);
    return `<li class="kv-flagship" data-product="${it.product}"><div class="kv-flagship-fig"><img src="${assetUrl(`assets/kv/previews/${f.preview}.webp`)}" alt="" loading="lazy" decoding="async" width="720" height="360"></div><div class="kv-flagship-body"><div class="kv-flagship-meta"><span class="kv-card-product">${esc(it.productName)}</span><span class="kv-chip kv-level" data-level="${it.level}">${it.level}</span>${subj ? `<span class="kv-chip">${esc(subj.name)}</span>` : ''}</div><h3><a href="${esc(it.url)}">${esc(it.title)}</a></h3><p>${esc(f.blurb)}</p><ul class="kv-concepts" aria-label="Concepts">${f.concepts.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>${f.behind ? `<a class="kv-behind" href="/about/technology/#${f.behind}">Behind the mathematics<span class="kv-visually-hidden">: ${esc(it.title)}</span></a>` : ''}</div></li>`;
  }).join('')}</ul>`;
}

function pathsHTML(reg, cur) {
  const info = cur.pathInfo || {};
  return `<ol class="kv-paths">${reg.paths.map((p) => {
    const m = info[p.title] || {};
    return `<li class="kv-path"><h3>${esc(p.title)}</h3><p class="kv-path-goal">${esc(m.objective || p.blurb)}</p><dl class="kv-path-facts"><div><dt>Explorers</dt><dd>${p.steps.length}</dd></div><div><dt>Helps to know first</dt><dd>${esc(m.prerequisites || 'None')}</dd></div></dl><ol class="kv-route" aria-label="Steps in ${esc(p.title)}">${p.steps.map((s) => `<li><span class="kv-route-name">${esc(s)}</span></li>`).join('')}</ol><a class="kv-path-start" href="${esc(p.startUrl)}">Start with ${esc(p.steps[0])}</a></li>`;
  }).join('')}</ol>`;
}

// ---------------------------------------------------------------- documents
const KV_DARK = '<script>/*kv-dark*/(function(){try{var m=document.cookie.match(/(?:^|;\\s*)kv_look=([^;]*)/),v=m?decodeURIComponent(m[1]).split("-"):[],t=v[0],h=document.documentElement,q=window.matchMedia&&matchMedia("(prefers-color-scheme: dark)");if(t==="light"||t==="dark")h.setAttribute("data-theme",t);function f(){if(t==="dark"||(t!=="light"&&q&&q.matches))h.setAttribute("data-dark","");else h.removeAttribute("data-dark");}f();if(q&&q.addEventListener)q.addEventListener("change",f);var z=+v[1];if(z>100&&z<=150)h.style.zoom=z/100;}catch(e){}})();</script>';
const hashOf = (p) => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, p))).digest('hex').slice(0, 10);
// Content Security Policy for the generated platform pages (Explore and subject pages; they carry no ads).
// GitHub Pages cannot send headers, so this is a <meta> policy, which cannot express frame-ancestors, sandbox or
// reporting; see docs/SECURITY.md. The only inline script is the theme snippet above, allowed by its hash.
// Firebase (issue reports) loads from www.gstatic.com and talks to firestore.googleapis.com.
const KV_DARK_HASH = crypto.createHash('sha256').update(KV_DARK.replace(/^<script>/, '').replace(/<\/script>$/, '')).digest('base64');
export const CSP = [
  "default-src 'self'",
  `script-src 'self' 'sha256-${KV_DARK_HASH}' https://www.gstatic.com/firebasejs/`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self' https://firestore.googleapis.com",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  'upgrade-insecure-requests',
].join('; ');
export function assetUrl(p) { return `/${p}?v=${hashOf(p)}`; }
export function headAssets(extra = []) {
  extra = [...extra, 'assets/kv/atlas.css'];
  return `<link rel="stylesheet" href="${assetUrl('assets/kv/kv.css')}">${extra.map((f) => `\n<link rel="stylesheet" href="${assetUrl(f)}">`).join('')}
<link rel="icon" href="/logo.svg" type="image/svg+xml">`;
}
// Monthly users (2.3): a figure the owner gives in data/curation.json (site.monthlyUsers: { atLeast, note }), not
// one Knovay measures; its analytics are off. A badge above the headline shows it; the note under the numbers says
// how it was counted and is always shown with it.
function usersOf(cur) { const u = cur.site && cur.site.monthlyUsers; return u && Number.isInteger(u.atLeast) && u.atLeast > 0 && u.note ? u : null; }
const PEOPLE = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M15.5 4.8a3.5 3.5 0 0 1 0 6.4M18 14.9c2 .8 3.2 2.5 3.5 5.1"/></svg>';
function usersBadge(cur) { const u = usersOf(cur); return u ? `<p class="kv-hero-users">${PEOPLE}<span><b>${u.atLeast.toLocaleString('en-US')}+</b> monthly active users</span></p>` : ''; }
function usersNote(cur) { const u = usersOf(cur); return u ? `<p class="kv-hero-note">${esc(u.note)}</p>` : ''; }

// AdSense (only when curation.site.ads is true): the loader in the head and one responsive unit on the homepage.
const ADSENSE_LOADER = '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6718569046102109" crossorigin="anonymous"></script>';
const ADSENSE_UNIT = `<div class="kv-ad">
        <!-- Knovay sidebar -->
        <ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-6718569046102109" data-ad-slot="7780655075" data-ad-format="auto" data-full-width-responsive="true"></ins>
        <script>(adsbygoogle = window.adsbygoogle || []).push({});</script>
      </div>`;

// preloadFonts (Milestone 2C, Linearia pages only): fetch the two text fonts with the HTML, so they usually arrive before
// the first paint and the heading does not reflow when they swap in (measured CLS 0.11 on slow phones without it).
const FONT_PRELOADS = ['source-sans-3-var.woff2', 'source-serif-4-600.woff2'].map((f) => `<link rel="preload" href="/assets/kv/fonts/${f}" as="font" type="font/woff2" crossorigin>`).join('\n');
function pageShell({ title, description, canonical, current, body, jsonld = [], scripts = [], modules = [], styles = [], noindex = false, reg, year, ogImage = `${SITE}/og-image.png`, preloadFonts = false }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
${KV_DARK}
<meta name="viewport" content="width=device-width, initial-scale=1">${noindex ? '\n<meta name="robots" content="noindex">' : ''}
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
${preloadFonts ? FONT_PRELOADS + '\n' : ''}${headAssets(styles)}
${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
${languageHead()}</head>
<body>
<a class="kv-skip" href="#main">Skip to content</a>
${headerHTML(current)}
<main id="main">
${body}
</main>
${footerHTML(reg, year)}
<script src="${assetUrl('assets/kv/kv-analytics.js')}" defer></script>
<script src="${assetUrl('assets/kv/kv-search.js')}" defer></script>
<script src="${assetUrl('assets/kv/kv-ui.js')}" defer></script>
<script src="${assetUrl('assets/kv/kv-feedback.js')}" defer></script>
${scripts.map((s) => `<script src="${assetUrl(s)}" defer></script>`).join('\n')}${modules.map((s) => `\n<script type="module" src="${assetUrl(s)}"></script>`).join('')}
</body>
</html>
`;
}
const crumbsLD = (trail) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: trail.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url })) });
const crumbsHTML = (trail) => `<nav class="kv-crumbs" aria-label="Breadcrumb"><ol>${trail.map(([n, u], i) => i === trail.length - 1 ? `<li><span aria-current="page">${esc(n)}</span></li>` : `<li><a href="${u.replace(SITE, '')}">${esc(n)}</a></li>`).join('')}</ol></nav>`;

function subjectPage(reg, s, year) {
  const info = subjectNoun(reg, s.slug);
  const url = `${SITE}/subjects/${s.slug}/`;
  const lab = LABS.find(l => isPublic(l) && l.pages.subject === s.slug && l.pages.course);
  const routes = lab ? `<nav class="ks-ways" aria-label="Study this subject"><a href="${lab.path}">Start the ${lab.pathway.length}-step pathway</a><a href="/courses/${lab.pages.course}/">Course and applications</a></nav>` : '';
  const topics = [];
  for (const it of info.items) { let t = topics.find((x) => x.name === (it.topic || 'More')); if (!t) topics.push(t = { name: it.topic || 'More', items: [] }); t.items.push(it); }
  const extras = reg.items.filter((i) => i.subjects.includes(s.slug) && !COUNTABLE.has(i.type) && i.type !== 'lesson');
  const products = uniq(info.items.map((i) => i.product));
  const related = reg.subjects.filter((x) => x.group === s.group && x.slug !== s.slug && x.status === 'available');
  const trail = [['Knovay', `${SITE}/`], ['Subjects', `${SITE}/subjects/`], [s.name, url]];
  const kind = s.group === 'Physics' ? 'physics simulations' : s.slug === 'academic-competitions' ? 'UIL contest categories to practice' : products.length === 1 && products[0] === 'games' ? 'math games' : `interactive ${reg.products[products[0]].noun[1]}`;
  const body = `<div class="kv-pagehead"><div class="kv-wrap">${crumbsHTML(trail)}<h1>${esc(s.name)}</h1><p>${esc(s.intro)}</p><p class="kv-muted">${esc(info.text)} from ${products.map((p) => `<a href="${reg.products[p].home}">${esc(reg.products[p].name)}</a>`).join(' and ')}.</p>${routes}</div></div>
<div class="kv-section"><div class="kv-wrap">
${topics.map((t) => {
    const heading = topics.length === 1 ? `All ${info.text}` : t.name;   // a lone topic usually repeats the subject name
    return `<section class="kv-topic" aria-labelledby="t-${slugify(t.name)}"><h2 id="t-${slugify(t.name)}">${esc(heading)} ${topics.length === 1 ? '' : `<small>${t.items.length}</small>`}</h2><ul class="kv-cards">${t.items.map((it) => cardHTML(it, reg)).join('')}</ul></section>`;
  }).join('\n')}
${lessonsFor(s.slug).length ? `<section class="kv-topic" aria-labelledby="t-lessons"><h2 id="t-lessons">Guided lessons</h2><ul class="kv-cards">${lessonsFor(s.slug).map((l) => `<li class="kv-card"><h3 class="kv-card-title"><a href="/learn/${l.id}/">${lessonInline(l.title)}</a></h3><p>${lessonInline(l.summary)}</p><p class="kv-muted">Guided lesson, ${esc(l.level.toLowerCase())}, about ${l.minutes} minutes</p></li>`).join('')}</ul></section>
` : ''}${extras.length ? `<section class="kv-topic" aria-labelledby="t-more"><h2 id="t-more">Practice and guides</h2><ul class="kv-cards">${extras.map((it) => cardHTML(it, reg)).join('')}</ul></section>` : ''}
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
  const body = `<div class="kv-pagehead"><div class="kv-wrap">${crumbsHTML(trail)}<h1>Subjects</h1><a href="/courses/">Browse by course instead →</a><p>Every Knovay simulation, game and contest, sorted by what it teaches. ${reg.counts.total.toLocaleString('en-US')} resources in ${reg.subjects.filter((s) => s.status === 'available').length} subjects${reg.subjects.some((s) => s.status !== 'available') ? ', with more subjects planned' : ''}.</p></div></div>
<div class="kv-section"><div class="kv-wrap">${subjectIndexHTML(reg, 'h2')}</div></div>`;
  return pageShell({ reg, year, title: 'Subjects: math, physics and competition practice | Knovay', description: `Browse ${reg.counts.total} free interactive math and science resources by subject: geometry, calculus, mechanics, optics, electricity and magnetism, probability and UIL contest practice.`, canonical: url, current: 'subjects', body, jsonld: [crumbsLD(trail)] });
}

function explorePage(reg, year) {
  const url = `${SITE}/explore/`;
  const trail = [['Knovay', `${SITE}/`], ['Explore', url]];
  const avail = reg.subjects.filter((s) => s.status === 'available');
  const byGroup = Object.entries(TYPE_GROUP_LABEL);
  const first = ['physica/projectile','geoproof/pythagorean-theorem','calculo/derivative-tangent','linear-algebra/matrix-transformations','calculo/gradient-directional'];
  const rank = i => first.includes(i.id) ? first.indexOf(i.id) : first.length;
  const items = [...reg.items].sort((a,b) => rank(a) - rank(b));
  const body = `<div class="kv-pagehead"><div class="kv-wrap">${crumbsHTML(trail)}<h1>Explore Knovay</h1><p>Search ${reg.items.length} resources, including ${reg.counts.total} simulations, games and contest categories plus ${reg.items.length-reg.counts.total} lessons and supporting pages.</p>
<nav class="ks-ways" aria-label="Find a starting point"><a href="/collections/">Collections</a><a href="/courses/">Browse by course</a><a href="/learn/#shorts">Five-minute investigations</a><a href="/notebook/">My notebook</a></nav></div></div>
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
  return pageShell({ reg, year, title: 'Explore simulations, games and UIL contest practice | Knovay', description: `Search ${reg.counts.total} free interactive math and science resources by name, concept, subject, lab and level: ${PRODUCT_ORDER.filter((p) => reg.products[p]).map((p) => reg.products[p].name).join(', ').replace(/, ([^,]*)$/, ' and $1')}.`, canonical: url, current: 'explore', body, jsonld: [crumbsLD(trail)], scripts: ['assets/kv/explore.js'] });
}

function sitemap(reg, date, site) {
  const urls = ['/', '/explore/', '/subjects/', '/collections/', '/classroom/', '/teachers/', '/courses/', ...coursePaths, ...reg.subjects.filter((s) => s.status === 'available').map((s) => `/subjects/${s.slug}/`), '/games/', ...(LESSONS.length ? ['/learn/', ...LESSONS.map((l) => `/learn/${l.id}/`)] : []), ...LABS.filter(isPublic).flatMap((lab) => [lab.path, ...lab.explorers.map((e) => `${lab.path}${e.slug}/`)]), ...(site.aboutPublished ? ['/about/'] : []), '/about/technology/', '/privacy.html'];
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

const NUMBER_WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
const numberWord = (n) => NUMBER_WORDS[n] || String(n);
// Linearia's pathway and guided activities on the homepage (Knovay 2.2): counted from content/linear-algebra/lab.json
// and the lessons, like the hub's own beta facts
function laRoutesHTML() {
  const steps = (LA_DATA.pathway || []).length, acts = LESSONS.filter((l) => l.subject === 'linear-algebra').length;
  if (!steps && !acts) return '';
  const name = esc(LA_DATA.name), sentence = esc(LA_DATA.nameInSentence || LA_DATA.name);
  return `<p class="kv-paths-also">${sentence.charAt(0).toUpperCase() + sentence.slice(1)} has its own ${steps ? `<a href="${LA_DATA.path || '/linear-algebra/'}#la-path-h">${steps}-step pathway</a>, from vectors to low-rank approximation` : ''}${steps && acts ? ', and ' : ''}${acts ? `<a href="${LA_DATA.path || '/linear-algebra/'}#la-lessons-h">${acts} guided activities</a> in which you predict, experiment and check your reasoning` : ''}. Like the paths above, ${name}'s pathway is a sequence of explorers, not a complete course.</p>`;
}
function homeRegions(reg, year, cur) {
  const c = reg.counts;
  const sims = c.byTypeGroup.simulation || 0;
  const ads = !!(cur.site && cur.site.ads);
  return {
    // Without ads the homepage gets the same Content Security Policy as the generated pages (AdSense needs too many
    // hosts for a useful policy, so there is none while ads are on).
    csp: ads ? '' : `<meta http-equiv="Content-Security-Policy" content="${CSP}">`,
    // home.css is inlined: one render-blocking request fewer on the page where first paint matters most
    // (Milestone 1.6 benchmark: +110 ms on a throttled phone with it as a second stylesheet).
    head: languageHead()+headAssets() + ['home', ...(PRODUCT_ORDER.some(p => reg.products[p] && subLabPanels(reg, p, LABS, LESSONS).length) ? ['home-sublab'] : []), 'atlas-home']
      .map(name => `\n<style>${read('assets/kv/'+name+'.css').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '\n').trim()}</style>`).join('') + (ads ? '\n' + ADSENSE_LOADER : ''),
    header: headerHTML('home'),
    'atlas-sections': atlasSections(reg, esc),
    'atlas-count': String(sims),
    footer: footerHTML(reg, year),
    'hero-stats': `<li><b>${sims}</b> simulations</li><li><b>${c.byProduct.games || 0}</b> math games</li><li><b>${c.byProduct.uil || 0}</b> UIL contest categories</li><li><b>${reg.subjects.filter((s) => s.status === 'available').length}</b> subjects</li>`,
    // the owner's monthly-user figure (curation.site.monthlyUsers): a badge above the headline, and how it was counted under the numbers
    'hero-badge': usersBadge(cur),
    'hero-users': usersNote(cur),
    labs: labPanelsHTML(reg, cur),
    // the heading names as many labs as the registry has products (Knovay 2.2: "Six labs, one platform")
    'labs-heading': `${numberWord(PRODUCT_ORDER.filter((p) => reg.products[p]).length)} labs, one platform`,
    'la-routes': laRoutesHTML(),
    'labs-total': `${c.total.toLocaleString('en-US')} activities include ${sims} simulations, ${c.byProduct.games || 0} math games and ${c.byProduct.uil || 0} UIL contest categories. With ${reg.items.length - c.total} lessons and supporting pages, Explore lists ${reg.items.length} resources.`,
    flagships: flagshipsHTML(reg, cur),
    subjects: subjectIndexHTML(reg),
    paths: pathsHTML(reg, cur),
    'paths-count': `${reg.paths.length}`,
    ad: ads ? ADSENSE_UNIT : '',
    scripts: ['kv-math.js', 'kv-search.js', 'kv-ui.js', 'hero-lab.js', 'atlas-home.js', 'kv-feedback.js'].map((f) => `<script src="${assetUrl('assets/kv/' + f)}" defer></script>`).join('\n'),
    jsonld: `<script type="application/ld+json">${JSON.stringify([
      { '@context': 'https://schema.org', '@type': 'Organization', name: 'Knovay', url: `${SITE}/`, logo: `${SITE}/logo.svg`, description: 'An independent educational platform building free, interactive tools for learning mathematics and science.', brand: PRODUCT_ORDER.map((p) => reg.products[p].name) },
      { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Knovay', url: `${SITE}/`, potentialAction: { '@type': 'SearchAction', target: `${SITE}/explore/?q={search_term_string}`, 'query-input': 'required name=search_term_string' } },
    ])}</script>`,
  };
}

// ---------------------------------------------------------------- about pages
// Hand-written content lives in content/*.html; the build wraps it in the shared page shell. /about/ stays out of
// the sitemap and carries noindex until curation.site.aboutPublished is true (the owner approves the wording);
// /about/technology/ names no one and is indexed normally.
// The architecture diagram on /about/, drawn from the registry (the labs in PRODUCT_ORDER, with their names and
// addresses), so it cannot fall behind the labs. The figure scrolls sideways on narrow screens, so it is a labelled,
// focusable region (keyboard users can scroll it; axe: scrollable-region-focusable).
function architectureSVG(reg) {
  const labs = PRODUCT_ORDER.filter((p) => reg.products[p]).map((p) => ({ name: reg.products[p].name, where: reg.products[p].home.replace(/^https:\/\//, '').replace(/\/$/, '') }));
  const n = labs.length, top = 20, step = 46, bottom = top + (n - 1) * step + 40, mid = Math.round((top + bottom) / 2), H = bottom + 80;
  const names = labs.map((l) => l.name).join(', ').replace(/, ([^,]*)$/, ' and $1');
  const boxes = labs.map((l, i) => { const y = top + i * step; return `<rect x="10" y="${y}" width="210" height="40" rx="6"/>`; }).join('');
  const texts = labs.map((l, i) => { const y = top + i * step; return `<text x="22" y="${y + 17}" fill="#0E1B2E" font-weight="700">${esc(l.name)}</text><text x="22" y="${y + 33}" fill="#5F6B7D" font-size="11">${esc(l.where)}</text>`; }).join('');
  const arrows = labs.map((l, i) => { const y = top + i * step + 20; return `<path d="M220 ${y} C 252 ${y} 252 ${mid} 276 ${mid}"/>`; }).join('');
  return `<figure class="kv-diagram" tabindex="0" role="region" aria-label="Diagram: how Knovay fits together (scrolls sideways on narrow screens)">
<svg viewBox="0 0 800 ${H}" role="img" aria-labelledby="arch-t arch-d"><title id="arch-t">How Knovay fits together</title><desc id="arch-d">${n < 11 ? ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][n] : n} labs, ${esc(names)}, are read by a build step that produces one content registry. The registry generates knovay.com's search, subject pages and homepage counts. Every site is served as static files; an optional Firebase service stores accounts, feedback and UIL team data.</desc>
<g font-family="Source Sans 3, Source Sans 3 Fallback, Arial, sans-serif" font-size="14">
<g fill="#fff" stroke="#B4BFCD" stroke-width="1.5">${boxes}</g>
${texts}
<g stroke="#485466" stroke-width="1.5" fill="none" marker-end="url(#ah)">${arrows}</g>
<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#485466"/></marker></defs>
<rect x="280" y="${mid - 35}" width="190" height="70" rx="6" fill="#0B1F3A"/><text x="375" y="${mid - 6}" fill="#fff" font-weight="700" text-anchor="middle">Content registry</text><text x="375" y="${mid + 15}" fill="#C9D5E6" font-size="12" text-anchor="middle">one record per resource</text>
<path d="M470 ${mid} L 526 ${mid}" stroke="#485466" stroke-width="1.5" marker-end="url(#ah)"/>
<rect x="530" y="${mid - 60}" width="260" height="120" rx="6" fill="#fff" stroke="#F2B632" stroke-width="2"/><text x="660" y="${mid - 32}" fill="#0E1B2E" font-weight="700" text-anchor="middle">knovay.com</text>
<g fill="#485466" font-size="13" text-anchor="middle"><text x="660" y="${mid - 8}">search across every lab</text><text x="660" y="${mid + 12}">subject pages, homepage counts</text><text x="660" y="${mid + 32}">sitemap and checks</text></g>
<rect x="530" y="${mid + 80}" width="260" height="56" rx="6" fill="#F4F6F9" stroke="#B4BFCD" stroke-dasharray="5 4"/><text x="660" y="${mid + 104}" fill="#0E1B2E" font-weight="700" text-anchor="middle">Firebase (optional)</text><text x="660" y="${mid + 124}" fill="#485466" font-size="12" text-anchor="middle">accounts, feedback, UIL teams</text>
<text x="10" y="${H - 28}" fill="#5F6B7D" font-size="12">Every site is plain HTML, CSS and JavaScript, served as static files.</text>
<text x="10" y="${H - 10}" fill="#5F6B7D" font-size="12">The labs work fully without Firebase; only sign-in and sending feedback need it.</text>
</g></svg>
</figure>`;
}
function aboutPages(reg, year, cur) {
  const pub = !!(cur.site && cur.site.aboutPublished);
  const out = [];
  const fill = (html) => html.replace('{{architecture}}', () => architectureSVG(reg)).replace(/\{\{count:(\w+)(?::([\w-]+))?\}\}/g, (_, k, p) => {
    const c = reg.counts;
    const v = k === 'total' ? c.total : k === 'sims' ? c.byTypeGroup.simulation : k === 'product' ? c.byProduct[p] : k === 'items' ? reg.items.length : k === 'subjects' ? reg.subjects.filter((s) => s.status === 'available').length : k === 'paths' ? reg.paths.length : null;
    if (v == null) throw new Error('unknown count ' + k);
    return Number(v).toLocaleString('en-US');
  }).replace(/\{\{verified:(\w+)\}\}/g, (_, k) => {
    // results of tools/flagship/verify.mjs (data/verification.json), so the page quotes the latest run, never by hand
    const V = readJSON('data/verification.json');
    if (k === 'on') return V.ranOn;
    if (k === 'passed') return String(V.passed);
    if (k === 'total') return String(V.passed + V.failed);
    throw new Error('unknown verified field ' + k);
  }).replace(/\{\{checks:([^}]+)\}\}/g, (_, sim) => {
    const V = readJSON('data/verification.json');
    const rows = V.results.filter((r) => r.sim === sim);
    if (!rows.length) throw new Error('no verification results for ' + sim);
    return `<table class="kv-checks"><caption>Checks run on the page's own code by <code>tools/flagship/verify.mjs</code> on ${V.ranOn}</caption><thead><tr><th scope="col">Check</th><th scope="col">Result</th><th scope="col">Measured</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${esc(r.name)}</td><td class="${r.ok ? 'kv-pass' : 'kv-fail'}">${r.ok ? 'Pass' : 'Fail'}</td><td>${esc(r.detail || '')}</td></tr>`).join('')}</tbody></table>`;
  });
  for (const [rel, src, title, description, styles] of [
    ['about/index.html', 'content/about.html', 'About Knovay', 'What Knovay is, why it exists, how its simulations are built and checked, and what comes next.', ['assets/kv/about.css']],
    ['about/technology/index.html', 'content/technology.html', 'How Knovay is built: five case studies in mathematical simulation | Knovay', 'Five Knovay simulations explained in depth: the equations, the numerical methods, how each was verified and what its limits are.', ['assets/kv/about.css']],
  ]) {
    if (!fs.existsSync(path.join(ROOT, src))) continue;
    const url = `${SITE}/${rel.replace(/index\.html$/, '')}`;
    const trail = rel.startsWith('about/technology') ? [['Knovay', `${SITE}/`], ['About', `${SITE}/about/`], ['How it\'s built', url]] : [['Knovay', `${SITE}/`], ['About', url]];
    const body = fill(read(src)).replace('{{crumbs}}', crumbsHTML(trail));
    out.push([rel, pageShell({ reg, year, title, description, canonical: url, current: 'about', body, styles, noindex: !pub && rel === 'about/index.html', jsonld: [crumbsLD(trail)] })]);
  }
  return out;
}

// ---------------------------------------------------------------- guided lessons (Milestone 2A)
// content/lessons/*.json are data, validated by assets/kv/learn/schema.js; an invalid lesson stops the build.
const LESSON_ACCENT = { geometry: 'geoproof', mechanics: 'physica', calculus: 'calculo', 'linear-algebra': 'linear', 'multivariable-calculus': 'calculo', 'differential-equations': 'calculo' };
let LESSONS = [], DEV_LESSONS = [];
// A lesson that names a development lab ("lab": "<content dir>", Milestone 3A) is that lab's guided activity: it is
// built under dev/learn/<id>/ like the lab's own pages (noindex, never in the registry, search, sitemap, lesson index
// or menus), and its related links may name the lab's explorers (product/slug) although they are not in the registry.
const lessonHref = (l) => (DEV_LESSONS.includes(l) ? `/dev/learn/${l.id}/` : `/learn/${l.id}/`);
function loadLessons(reg, labs = LABS) {
  const dir = path.join(ROOT, 'content/lessons');
  if (!fs.existsSync(dir)) return { lessons: [], devLessons: [], errors: [] };
  const ids = new Set(reg.items.map((i) => i.id)), errors = [], lessons = [], devLessons = [];
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
    let d; try { d = JSON.parse(read(`content/lessons/${f}`)); } catch (e) { errors.push(`${f}: not valid JSON (${e.message})`); continue; }
    const lab = d.lab ? labs.find((x) => x.dir === d.lab) : null;
    if (d.lab && !lab) { errors.push(`${f}: lab "${d.lab}" does not exist`); continue; }
    const v = validateLesson(d, { registryIds: lab && !isPublic(lab) ? new Set([...ids, ...lab.explorers.map((e) => `${lab.product}/${e.slug}`)]) : ids });
    if (!v.ok) { errors.push(...v.errors.map((e) => `${f}: ${e}`)); continue; }
    if (f !== `${d.id}.json`) { errors.push(`${f}: file name must be ${d.id}.json`); continue; }
    (lab && !isPublic(lab) ? devLessons : lessons).push(d);
  }
  const order = ['pythagorean-theorem', 'projectile-motion', 'riemann-sums', 'matrices-as-transformations', 'where-does-the-dimension-go', 'does-order-matter', 'discover-an-eigenvector', 'a-new-coordinate-system', 'how-close-can-you-get', 'undo-the-tilt', 'which-directions-matter-most', 'when-volume-disappears'];
  lessons.sort((a, b) => (order.indexOf(a.id) + 1 || 99) - (order.indexOf(b.id) + 1 || 99));
  for (const l of lessons) if (l.next && !lessons.some((x) => x.id === l.next)) errors.push(`${l.id}.json: next lesson "${l.next}" does not exist`);
  for (const l of devLessons) if (l.next && !devLessons.some((x) => x.id === l.next)) errors.push(`${l.id}.json: next lesson "${l.next}" is not an activity of the same development lab`);
  return { lessons, devLessons, errors };
}
// The development labs' activities: the same lesson page, under dev/learn/, with the lab's note at the top.
function devLessonPages(reg, year) {
  return DEV_LESSONS.map((l) => {
    const lab = LABS.find((x) => x.dir === l.lab), url = `${SITE}${lessonHref(l)}`, home = `${SITE}${outUrl(lab)}`;
    const trail = [['Knovay', `${SITE}/`], [lab.name, home], [l.title.replace(/\$/g, ''), url]];
    const related = (l.related || []).map((id) => lab.explorers.find((e) => `${lab.product}/${e.slug}` === id)).filter(Boolean).map((e) => ({ url: `${outUrl(lab)}${e.slug}/`, title: e.title, productName: lab.name }));
    const body = `<div class="kl-page" data-accent="${LESSON_ACCENT[l.subject]}">${DEV_NOTE(lab).replace('<p class="la-devnote"', '<div class="kv-wrap"><p class="la-devnote"').replace(/<\/p>$/, '</p></div>')}${lessonHTML(l, { crumbs: crumbsHTML(trail), related })}</div>`;
    return [`dev/learn/${l.id}/index.html`, pageShell({ reg, year, title: `${l.title.replace(/\$/g, '')}: a guided activity | ${lab.name} | Knovay`, description: l.summary.replace(/\$/g, '').slice(0, 300), canonical: url, current: 'subjects', body, styles: ['assets/kv/learn/learn.css', ...lessonStyles(l.sim)], modules: [lab.pages.activityModule || 'assets/kv/learn/runtime.js'], preloadFonts: lessonStyles(l.sim).length > 0, noindex: true, jsonld: [] })];
  });
}
const lessonsFor = (subject) => LESSONS.filter((l) => l.subject === subject);
function learnPages(reg, year, study) {
  const out = [];
  const indexUrl = `${SITE}/learn/`;
  for (const l of LESSONS) {
    const url = `${SITE}/learn/${l.id}/`;
    const lab = LABS.find(x => x.dir === l.lab);
    const parent = lab?.pages.activityModule ? [lab.name, SITE + lab.path] : ['Lessons', indexUrl];
    const trail = [['Knovay', `${SITE}/`], parent, [l.title.replace(/\$/g, ''), url]];
    const related = (l.related || []).map((id) => reg.items.find((i) => i.id === id)).filter(Boolean);
    const body = `<div class="kl-page" data-accent="${LESSON_ACCENT[l.subject]}">${lessonHTML(l, { crumbs: crumbsHTML(trail), related })}</div>`;
    out.push([`learn/${l.id}/index.html`, pageShell({ reg, year, title: `${l.title.replace(/\$/g, '')}: a guided lesson | Knovay`, description: l.summary.replace(/\$/g, '').slice(0, 300), canonical: url, current: 'learn', body, styles: ['assets/kv/learn/learn.css', ...lessonStyles(l.sim)], modules: [lab?.pages.activityModule || 'assets/kv/learn/runtime.js'], preloadFonts: lessonStyles(l.sim).length > 0,   // Linearia's guided activities are Linearia pages (Milestone 2D: fixes a font-swap layout shift)
     
      jsonld: [crumbsLD(trail), { '@context': 'https://schema.org', '@type': 'LearningResource', name: l.title.replace(/\$/g, ''), description: l.summary.replace(/\$/g, ''), url, learningResourceType: 'Guided lesson', educationalLevel: l.level, timeRequired: `PT${l.minutes}M`, isAccessibleForFree: true, teaches: l.objectives.map((o) => o.replace(/\$/g, '')), inLanguage: 'en' }] })]);
  }
  const trail = [['Knovay', `${SITE}/`], ['Lessons', indexUrl]];
  const cards = LESSONS.map((l) => `<li class="kl-card kl-page" data-accent="${LESSON_ACCENT[l.subject]}" data-lesson="${l.id}"><p class="kl-card-meta">${esc(reg.subjects.find((x) => x.slug === l.subject).name)}, ${esc(l.level.toLowerCase())}, about ${l.minutes} minutes</p><h2><a href="/learn/${l.id}/">${lessonInline(l.title)}</a></h2><p>${lessonInline(l.summary)}</p><p class="kl-card-status" aria-live="off"></p><p class="kl-card-bookmark" hidden>Bookmarked</p></li>`).join('');
  const catalog = LESSONS.map((l) => ({ id: l.id, lab: l.lab, title: l.title.replace(/\$/g, ''), url: `/learn/${l.id}/`, stages: l.stages.map((s) => s.id) }));
  const body = `<div class="kv-pagehead"><div class="kv-wrap">${crumbsHTML(trail)}<h1>Guided lessons</h1><p class="kv-lede">Each lesson turns a Knovay simulation into a short investigation: predict, experiment, find the pattern, see why it holds, then practise. No account needed.</p><p id="kl-resume" hidden><a class="kv-btn kv-btn--primary" href="/learn/">Resume</a></p></div></div>
<div class="kv-section"><div class="kv-wrap">
${lessonsIntro(study,esc)}
<ul class="kl-cards">${cards}</ul>
<section class="kl-tools" id="kl-tools" aria-labelledby="kl-tools-h" hidden><h2 id="kl-tools-h">Your progress</h2>
<p>Progress is kept only in this browser. Nothing is sent to Knovay. Download it to keep a copy or to move it to another device.</p>
<p class="kl-muted" id="kl-summary">Nothing is saved in this browser yet. Start a lesson, or load a progress file from another device.</p>
<div class="kl-actions"><button type="button" class="kv-btn kv-btn--primary" id="kl-export">Download my progress</button>
<label class="kv-btn kv-btn--quiet kl-file" for="kl-import">Load a progress file</label><input type="file" id="kl-import" accept="application/json,.json" class="kl-vh">
<label for="kl-import-mode" class="kl-vh">When loading</label><select id="kl-import-mode" class="kl-input"><option value="merge">Merge with this browser</option><option value="replace">Replace this browser’s progress</option></select>
<button type="button" class="kv-btn kv-btn--quiet" id="kl-reset">Erase my progress</button></div>
<div class="kl-reset-confirm" id="kl-reset-confirm" hidden><p>Erase all lesson progress, predictions, measurements and bookmarks saved in this browser? This cannot be undone.</p><div class="kl-actions"><button type="button" class="kv-btn kv-btn--primary" id="kl-reset-yes">Erase</button><button type="button" class="kv-btn kv-btn--quiet" id="kl-reset-no">Keep my progress</button></div></div>
<p id="kl-progress-status" role="status" aria-live="polite"></p></section>
</div></div>
<script type="application/json" id="kl-catalog">${JSON.stringify(catalog).replace(/</g, '\\u003c')}</script>`;
  out.push(['learn/index.html', pageShell({ reg, year, title: 'Guided lessons: learn by experimenting | Knovay', description: 'Guided lessons that turn Knovay simulations into short investigations: predict, experiment, explain and practise. Free, no account, progress saved in your browser.', canonical: indexUrl, current: 'learn', body, styles: ['assets/kv/learn/learn.css', 'assets/kv/study.css'], modules: ['assets/kv/learn/index.js'], jsonld: [crumbsLD(trail)] })]);
  return out;
}

// ---------------------------------------------------------------- labs hosted on knovay.com (Milestones 2B, 3A.0)
// Each content/<dir>/lab.json describes a lab: its explorers (page bodies in content/<dir>/<slug>.html), its pathway,
// and under "pages" how the generic templates below present it. A lab whose pages.visibility is "public" is part of
// the site (registry, search, sitemap, menus). A "development" lab is generated under dev/<path> for developers
// only: noindex, never in the registry, search, sitemap or menus, and dev/ is excluded from the deployed site
// (_config.yml), so it cannot be published by accident. Linearia is the first public lab; its pages are byte-identical
// to those of the single-lab build this replaced (tests/content/linearia-golden.test.mjs).
let LABS = [];
const isPublic = (lab) => (lab.pages && lab.pages.visibility) !== 'development';
const labDir = (lab) => lab.dir;
const outPath = (lab) => (isPublic(lab) ? lab.path.slice(1) : `dev/${lab.path.slice(1)}`);
const outUrl = (lab) => (isPublic(lab) ? lab.path : `/dev${lab.path}`);
const thumbOf = (lab, slug) => (lab.pages.thumbs ? `/${lab.pages.thumbs}${slug}.svg` : null);
// a lab without one thumbnail per explorer can give one for all of them (search results, its subject's tile)
const itemThumbOf = (lab, slug) => thumbOf(lab, slug) || (lab.pages.thumb ? `/${lab.pages.thumb}` : null);
function loadLabs(cur) {
  const root = path.join(ROOT, 'content'), labs = [], errors = [];
  const dirs = fs.existsSync(root) ? fs.readdirSync(root).filter((d) => fs.existsSync(path.join(root, d, 'lab.json'))).sort() : [];
  for (const dir of dirs) {
    const f = `content/${dir}/lab.json`;
    let lab; try { lab = JSON.parse(read(f)); } catch (e) { errors.push(`${f}: not valid JSON (${e.message})`); continue; }
    lab.dir = dir; lab.pages = lab.pages || {};
    if (!['public', 'development'].includes(lab.pages.visibility || 'public')) errors.push(`${f}: pages.visibility must be "public" or "development"`);
    if (!cur.products[lab.product]) errors.push(`${f}: product "${lab.product}" is not in data/curation.json`);
    // Only a lab's own product may precede its slug, in either build.
    const route = /^\/(?:([a-z0-9][a-z0-9-]*)\/)?([a-z0-9][a-z0-9-]*)\/$/.exec(lab.path || '');
    if (!route || (route[1] && route[1] !== lab.product)) errors.push(`${f}: expected /name/ or /${lab.product}/name/`);
    if (lab.pages.course && !coursePaths.includes(`/courses/${lab.pages.course}/`)) errors.push(`${f}: missing course`);
    if (labs.some((l) => l.path === lab.path)) errors.push(`${f}: path ${lab.path} is used by another lab`);
    const seen = new Set();
    if (lab.pages.feature) {
      const { explorer, image } = lab.pages.feature;
      if (!lab.explorers.some(e => e.slug === explorer) || !/^[a-z0-9-]+\.svg$/.test(image) ||
          !fs.existsSync(path.join(ROOT, lab.pages.thumbs, image))) errors.push(`${f}: invalid featured explorer or illustration`);
    }
    for (const e of lab.explorers || []) {
      if (!/^[a-z0-9][a-z0-9-]*$/.test(e.slug || '')) errors.push(`${f}: bad slug ${e.slug}`);
      if (seen.has(e.slug)) errors.push(`${f}: duplicate slug ${e.slug}`); seen.add(e.slug);
      for (const k of ['title', 'section', 'level', 'description', 'lede', 'script']) if (!e[k]) errors.push(`${f}: ${e.slug} has no ${k}`);
      if (!['Introductory', 'Intermediate', 'Advanced'].includes(e.level)) errors.push(`${f}: ${e.slug} has a bad level`);
      const needs = [`content/${dir}/${e.slug}.html`, e.script];
      if (lab.pages.thumbs) needs.push(`${lab.pages.thumbs}${e.slug}.svg`);
      for (const need of needs) if (need && !fs.existsSync(path.join(ROOT, need))) errors.push(`${f}: ${e.slug} needs ${need}`);
    }
    for (const p of lab.pathway || []) if (!(lab.explorers || []).some((e) => e.slug === p.explorer)) errors.push(`${f}: pathway step "${p.title}" names a missing explorer ${p.explorer}`);
    labs.push(lab);
  }
  const outputs = new Set();
  for (const lab of labs) {
    for (const path of [lab.path, ...(lab.explorers || []).map(e => lab.path + e.slug + '/')]) {
      const url = (isPublic(lab) ? '' : '/dev') + path;
      if (outputs.has(url)) errors.push(`${lab.dir}: duplicate page ${url}`);
      outputs.add(url);
    }
  }
  // Linearia first (its order in the menus and the sitemap predates this list), then the others by path.
  labs.sort((a, b) => (a.product === 'linear-algebra' ? -1 : b.product === 'linear-algebra' ? 1 : a.path < b.path ? -1 : 1));
  return { labs, errors };
}
function labItems(lab) {
  if (!lab || !isPublic(lab)) return [];
  return lab.explorers.map((e) => {
    const url = `${SITE}${lab.path}${e.slug}/`;
    return { product: lab.product, type: 'simulation', slug: e.slug, file: `${e.slug}/`, href: `${e.slug}/`, url, title: e.title, blurb: e.description, words: '', section: e.section, sectionId: null,
      thumbnail: itemThumbOf(lab, e.slug), level: e.level, keywords: e.keywords || [], source: { repo: 'knovay', file: `content/${labDir(lab)}/${e.slug}.html` },
      page: { title: e.title, description: e.description, canonical: url, h1: e.title } };
  });
}
// The guided lessons as registry items, so search, Explore and the subject pages know them. They are guides, not
// counted resources; each borrows the picture of the first simulation it builds on.
// Lesson simulations that draw with a lab's code need that lab's stylesheet (pages.lessonSims in its lab.json).
const lessonStyles = (sim) => { const lab = LABS.find((l) => (l.pages.lessonSims || []).includes(sim)); return lab ? lab.pages.styles || [] : []; };
function lessonItems(reg, lessons = LESSONS) {
  return lessons.map((l) => {
    const rel = (l.related || []).map((id) => reg.items.find((i) => i.id === id)).find(Boolean);
    return { id: `learn/${l.id}`, title: l.title.replace(/\$/g, ''), product: 'learn', productName: reg.products.learn.name, type: 'lesson', typeGroup: 'guide', subjects: [l.subject], topic: 'Guided lessons', level: l.level,
      gradeLevels: null, description: l.summary.replace(/\$/g, ''), summary: '', keywords: uniq(['guided lesson', 'lesson', ...l.objectives.join(' ').replace(/\$/g, '').toLowerCase().split(/[^a-z0-9²]+/).filter((w) => w.length > 4)]).slice(0, 24),
      url: `${SITE}/learn/${l.id}/`, thumbnail: rel ? rel.thumbnail : '/logo.svg', status: 'published', source: { repo: 'knovay', file: `content/lessons/${l.id}.json` } };
  });
}
// A lab's pathway (Milestone 2C): a suggested order through the explorers, with prerequisites, objectives and the
// guided lesson for each step when it exists. Not a course, and nothing is locked: every explorer stays open.
function pathwayHTML(lab, lessons) {
  if (!lab.pathway) return '';
  const base = outUrl(lab);
  const steps = lab.pathway.map((p, i) => {
    const ex = lab.explorers.find((e) => e.slug === p.explorer);
    const ls = p.lesson && lessons.find((l) => l.id === p.lesson);
    return `<li class="la-step"><h3 class="la-step-h"><span class="la-step-n">${i + 1}</span> ${esc(p.title)}</h3>
<p class="la-step-go"><a href="${base}${ex.slug}/">${esc(ex.title)}</a>${ls ? `, then the guided ${lab.pages.lessonWord || 'lesson'} <a href="${lessonHref(ls)}">${lessonInline(ls.title)}</a>` : ''}</p>
<p class="la-step-pre"><b>Before this:</b> ${p.prerequisites.map(esc).join(' ')}</p>
<p class="la-step-obj-h"><b>You will be able to:</b></p><ul class="la-step-obj">${p.objectives.map((o) => `<li>${esc(o)}</li>`).join('')}</ul></li>`;
  }).join('');
  return `<h2 id="la-path-h">The ${esc(lab.name)} pathway</h2>
<p class="la-hub-intro">${esc(lab.pages.pathwayIntro || '')}</p>
<ol class="la-path" aria-labelledby="la-path-h">${steps}</ol>`;
}
function pathwayNav(lab, slug) {
  if (!lab.pathway) return '';
  const base = outUrl(lab);
  const idx = lab.pathway.map((p, i) => (p.explorer === slug ? i : -1)).filter((i) => i >= 0);
  if (!idx.length) return '';
  const n = lab.pathway.length, first = idx[0], last = idx[idx.length - 1];
  const nameOf = (i) => { const p = lab.pathway[i]; return `<a href="${base}${p.explorer}/">step ${i + 1}, ${esc(p.title.charAt(0).toLowerCase() + p.title.slice(1))}</a>`; };
  const where = idx.length > 1 ? `Steps ${idx.map((i) => i + 1).join(' and ')} of ${n}` : `Step ${first + 1} of ${n}`;
  const titles = idx.map((i) => esc(lab.pathway[i].title)).join(' and ');
  return `<nav class="la-path-nav" aria-label="${esc(lab.name)} pathway"><p>${where} in the <a href="${base}#la-path-h">${esc(lab.name)} pathway</a>: ${titles}.${first > 0 ? ` Before it: ${nameOf(first - 1)}.` : ''}${last < n - 1 ? ` Next: ${nameOf(last + 1)}.` : ' This is the last step for now.'}</p></nav>`;
}
// For a development lab: said at the top of every page, so a screenshot of one can never pass for a public page.
const DEV_NOTE = (lab) => `<p class="la-devnote" role="note"><b>${esc(lab.pages.devLabel || 'Developer reference, not published.')}</b> ${esc(lab.pages.devNote || 'This page is generated for developers only: it is not in the site’s menus, search or sitemap, and it is not part of the deployed site.')}</p>`;
function labPages(reg, year) {
  return LABS.flatMap((lab) => labPagesFor(lab, reg, year));
}
function labPagesFor(lab, reg, year) {
  const out = [], P = lab.pages, pub = isPublic(lab), base = outUrl(lab), home = `${SITE}${base}`;
  const items = pub ? lab.explorers.map((e) => reg.items.find((i) => i.id === `${lab.product}/${e.slug}`)) : [];
  const lessons = pub ? LESSONS.filter((l) => l.lab ? l.lab === lab.dir : l.subject === P.subject) : DEV_LESSONS.filter((l) => l.lab === lab.dir);
  const dev = pub ? '' : DEV_NOTE(lab);
  for (const e of lab.explorers) {
    const url = `${home}${e.slug}/`;
    const trail = [['Knovay', `${SITE}/`], [lab.name, home], [e.title, url]];
    const related = pub ? [...(e.related || []).map((id) => reg.items.find((i) => i.id === id)).filter(Boolean), ...items.filter((it) => it.id !== `${lab.product}/${e.slug}`)] : [];
    const relLessons = lessons.filter((l) => (l.related || []).includes(`${lab.product}/${e.slug}`));
    const pathNav = pathwayNav(lab, e.slug);
    const others = pub ? `<ul class="kv-cards">${related.map((it) => cardHTML(it, reg)).join('')}</ul>` : `<ul class="la-devlist">${lab.explorers.filter((x) => x.slug !== e.slug).map((x) => `<li><a href="${base}${x.slug}/">${esc(x.title)}</a></li>`).join('')}</ul>`;
    const body = `<div class="la-page" data-explorer="${e.slug}" data-product="${lab.product}"><div class="kv-pagehead"><div class="kv-wrap">${crumbsHTML(trail)}${dev}<p class="la-eyebrow">${esc(lab.name)}, ${esc(e.level.toLowerCase())}</p><h1>${esc(e.title)}</h1><p class="kv-lede">${esc(e.lede)}</p>${pub ? '<a class="ks-open" href="/study/?lab=' + lab.product + '/' + e.slug + '&amp;mode=learn">Study &amp; compare ↗</a>' : ''}</div></div>
${read(`content/${labDir(lab)}/${e.slug}.html`).trim()}
<section class="kv-section" aria-labelledby="la-rel-h"><div class="kv-wrap"><h2 id="la-rel-h">Keep going</h2>
${pathNav}${relLessons.length ? `<p>Guided ${P.lessonWord || 'lesson'}: ${relLessons.map((l) => `<a href="${lessonHref(l)}">${lessonInline(l.title)}</a>`).join(', ')}.</p>` : ''}${others}
<p class="la-help">${esc(lab.note)} <a href="${base}">All ${esc(lab.name)} explorers</a>.</p></div></section></div>`;
    out.push([`${outPath(lab)}${e.slug}/index.html`, pageShell({ reg, year, title: `${e.title}: interactive explorer | ${lab.name} | Knovay`, description: e.description, canonical: url, current: 'subjects', body,
      styles: P.styles || [], modules: [e.script], preloadFonts: true, noindex: !pub,
      jsonld: pub ? [crumbsLD(trail), { '@context': 'https://schema.org', '@type': 'LearningResource', name: e.title, description: e.description, url, learningResourceType: 'Interactive simulation', educationalLevel: e.level, isAccessibleForFree: true, inLanguage: 'en', isPartOf: { '@type': 'CreativeWork', name: lab.name, url: home }, about: P.about }] : [] })]);
  }
  const trail = [['Knovay', `${SITE}/`], [lab.name, home]];
  // Milestone 2D: a compact directory near the top, grouped, with the flagships marked and a "continue" line filled in
  // by the hub module from this browser's own progress (nothing is sent anywhere)
  const pathIndex = (slug) => { const i = (lab.pathway || []).findIndex((p) => p.explorer === slug); return i < 0 ? 99 : i; };
  const groups = (lab.groups || []).map((g) => ({ ...g, list: lab.explorers.filter((e) => e.group === g.name).sort((a, b) => pathIndex(a.slug) - pathIndex(b.slug)) })).filter((g) => g.list.length);
  const flags = lab.explorers.filter((e) => e.flagship), apps = lab.explorers.filter((e) => e.application);
  // the lab in plain facts, counted from the data (release review, brief §9)
  const fill = (t) => t.replace('{explorers}', lab.explorers.length).replace('{lessons}', lessons.length).replace('{steps}', (lab.pathway || []).length);
  const facts = (P.facts || []).map(fill);
  const betaFacts = facts.length ? `<ul class="la-beta-facts" aria-label="About this public beta">${facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : '';
  const quick = groups.length ? `<section class="la-quick" aria-labelledby="la-quick-h"><h2 id="la-quick-h">Jump to an explorer</h2>
<p class="la-help">${flags.length ? `New here? Start with a flagship: ${flags.map((e) => `<a href="${base}${e.slug}/">${esc(e.title)}</a>`).join(', ').replace(/, ([^,]*)$/, ' or $1')}.` : ''}${apps.map((e) => ` For a practical application, try <a href="${base}${e.slug}/">${esc(e.title)}</a>: ${esc(e.application)}.`).join('')}</p>
<p class="la-resume" id="la-resume" hidden></p>
<div class="la-quick-grid">${groups.map((g) => `<section class="la-qgroup" aria-labelledby="la-q-${slugify(g.name)}"><h3 id="la-q-${slugify(g.name)}">${esc(g.name)}</h3><p class="la-qblurb">${esc(g.blurb)}</p><ul>${g.list.map((e) => `<li><a href="${base}${e.slug}/" data-slug="${e.slug}">${esc(e.title)}</a>${e.flagship ? ' <span class="la-badge">Flagship</span>' : ''}${e.application ? ' <span class="la-badge la-badge-app">Application</span>' : ''}</li>`).join('')}</ul></section>`).join('')}</div></section>` : '';
  const cards = lab.explorers.map((e) => `<li class="la-card${e.flagship ? ' la-flag' : ''}">${thumbOf(lab, e.slug) ? `<div class="la-card-fig"><img src="${thumbOf(lab, e.slug)}" alt="" width="320" height="160" loading="lazy" decoding="async"></div>` : ''}<div class="la-card-body"><p class="la-card-meta">${esc(e.section)}, ${esc(e.level.toLowerCase())}${e.flagship ? '. Start here' : ''}</p><h3><a href="${base}${e.slug}/">${esc(e.title)}</a></h3><p>${esc(e.description)}</p></div></li>`).join('');
  const courseLinks = pub && P.course ? `<nav class="ks-ways" aria-label="More ways to explore"><a href="/courses/${P.course}/">Course and applications</a><a href="/explore/?subject=${P.subject}">Browse the catalog</a></nav>` : '';
  const subjectLinks = P.subject && pub ? `\n<p><a href="/subjects/${P.subject}/">${esc(P.about)} on Knovay</a>, or <a href="/explore/?subject=${P.subject}">search the subject</a>.</p>` : '';
  const feature = P.feature;
  const visual = feature ? `<a class="ode-feature" href="${base}${feature.explorer}/"><img src="/${P.thumbs}${feature.image}" width="480" height="260" alt="${esc(feature.alt)}"><span>${esc(feature.label)}</span></a>` : '';
  const body = `<div class="la-page" data-product="${lab.product}"><div class="kv-pagehead"><div class="kv-wrap">${feature ? '<div>' : ''}${crumbsHTML(trail)}${dev}<p class="la-eyebrow">${esc(lab.subtitle)}, from ${esc(lab.parent)}${lab.stage ? ` <span class="la-badge la-stage">${esc(lab.stage)}</span>` : ''}</p><h1 class="la-brand">${esc(lab.name)}</h1><p class="la-tagline">${esc(lab.tagline)}</p><p class="kv-lede la-hub-intro">${esc(lab.intro)}</p>${betaFacts}${courseLinks}${feature ? '</div>' : ''}${visual}</div></div>
<div class="kv-section"><div class="kv-wrap">
${quick}
${pathwayHTML(lab, lessons)}
<h2 id="la-all-h">All explorers</h2><p>${esc(P.allIntro || '')}</p><ul class="la-cards" aria-labelledby="la-all-h">${cards}</ul>
${lessons.length ? `<h2 id="la-lessons-h">Guided ${P.lessonWord ? `${P.lessonWord.replace(/y$/, 'ie')}s` : 'lessons'}</h2><ul class="la-lessons">${lessons.map((l) => `<li><a href="${lessonHref(l)}" data-lesson="${l.id}">${lessonInline(l.title)}</a>: ${lessonInline(l.summary)}</li>`).join('')}</ul>` : ''}
${lab.planned ? `<h2>What ${esc(lab.nameInSentence || lab.name)} does not cover</h2><p class="la-planned">${esc(lab.status)}</p><ul class="la-planned">${lab.planned.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
${P.numbersNote ? `<h2>How the numbers work</h2><p class="la-hub-intro">${esc(P.numbersNote)}</p>` : ''}${P.resultKinds ? `<h2 id="la-results-h">What each kind of result means</h2><dl class="la-results" aria-labelledby="la-results-h">${P.resultKinds.map((k) => `<dt>${esc(k.term)}</dt><dd>${esc(k.text)}</dd>`).join('')}</dl>` : ''}${P.reviewStatus ? `<h2>How the mathematics has been checked</h2><p class="la-hub-intro">${esc(P.reviewStatus)}</p>` : ''}${subjectLinks}
</div></div></div>`;
  out.push([`${outPath(lab)}index.html`, pageShell({ reg, year, title: `${lab.name}: ${lab.subtitle.toLowerCase()} | Knovay`, description: `${lab.intro} Free, in the browser, no account needed.`.slice(0, 300), canonical: home, current: 'subjects', body, styles: P.styles || [], modules: P.hubModule ? [P.hubModule] : [], preloadFonts: true, noindex: !pub,
    jsonld: pub ? [crumbsLD(trail), { '@context': 'https://schema.org', '@type': 'CollectionPage', name: lab.name, alternateName: lab.subtitle, description: lab.tagline, url: home, isPartOf: { '@type': 'WebSite', name: 'Knovay', url: `${SITE}/` }, mainEntity: { '@type': 'ItemList', numberOfItems: items.length, itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, url: it.url, name: it.title })) } }] : [] })]);
  return out;
}

// The whole registry as the site uses it: extracted items, the lab's explorers, then the guided lessons (which are
// validated against the registry and added to it). The build and the tests both use this.
export function assembleRegistry(ext, cur) {
  const LB = loadLabs(cur);
  const linearia = LB.labs.find((l) => l.product === 'linear-algebra') || null;
  if (LB.errors.length) return { registry: null, errors: LB.errors.map((e) => 'lab: ' + e), warnings: [], lab: null, labs: [], lessons: [] };
  LABS = LB.labs;   // lessonItems and the lesson pages read the labs' settings
  const r = buildRegistry({ ...ext, items: [...ext.items, ...LB.labs.flatMap(labItems)] }, cur);
  if (r.errors.length) return { ...r, lab: linearia, labs: LB.labs, lessons: [] };
  const L = loadLessons(r.registry, LB.labs);
  if (L.errors.length) return { registry: r.registry, errors: L.errors.map((e) => 'lesson: ' + e), warnings: r.warnings, lab: linearia, labs: LB.labs, lessons: [], devLessons: [] };
  const errors = [];
  for (const it of lessonItems(r.registry, L.lessons)) {
    if (r.registry.items.some((i) => i.id === it.id)) errors.push(`lesson ${it.id} clashes with a registry id`);
    else r.registry.items.push(it);
  }
  return { registry: r.registry, errors, warnings: r.warnings, lab: linearia, labs: LB.labs, lessons: L.lessons, devLessons: L.devLessons };
}

// ---------------------------------------------------------------- main
function writeIfChanged(rel, content) {
  const fp = path.join(ROOT, rel);
  if (fs.existsSync(fp) && fs.readFileSync(fp, 'utf8') === content) return false;
  if (VERIFY) { stale.push(rel); return false; }
  fs.mkdirSync(path.dirname(fp), { recursive: true });
  fs.writeFileSync(fp, content); return true;
}
function main() {
  const ext = readJSON('data/extracted.json');
  const cur = readJSON('data/curation.json');
  const A = assembleRegistry(ext, cur);
  A.warnings.forEach((w) => console.warn('warning:', w));
  if (A.errors.length) { A.errors.forEach((e) => console.error('error:', e)); console.error(`${A.errors.length} error(s); nothing written.`); process.exit(1); }
  const registry = A.registry;
  LABS = A.labs; LESSONS = A.lessons; DEV_LESSONS = A.devLessons || [];
  const study = studyData(registry, LESSONS);
  const pubLabs = LABS.filter(isPublic), devLabs = LABS.filter((l) => !isPublic(l));
  console.log(`registry ok: ${registry.items.length} items, ${registry.counts.total} counted, ${A.warnings.length} warning(s); lab explorers: ${pubLabs.reduce((n, l) => n + l.explorers.length, 0)}; lessons ok: ${LESSONS.length}${devLabs.length ? `; development labs (not published): ${devLabs.map((l) => `${l.dir} (${l.explorers.length})`).join(', ')}` : ''}${DEV_LESSONS.length ? `; development activities: ${DEV_LESSONS.length}` : ''}`);
  if (CHECK_ONLY) return;
  const date = ext.generatedAt.slice(0, 10), year = date.slice(0, 4);
  const out = [];
  const regJSON = '{\n' + Object.entries(registry).map(([k, v]) => k === 'items'
    ? ` "items": [\n${v.map((i) => '  ' + JSON.stringify(i)).join(',\n')}\n ]`
    : ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n';
  if (writeIfChanged('data/registry.json', regJSON)) out.push('data/registry.json');
  for (const f of standalone.knovay) if(writeIfChanged(f,attachLanguage(read(f)))) out.push(f);
  for (const s of registry.subjects.filter((s) => s.status === 'available')) if (writeIfChanged(`subjects/${s.slug}/index.html`, subjectPage(registry, s, year))) out.push(`subjects/${s.slug}/`);
  if (writeIfChanged('subjects/index.html', subjectsIndexPage(registry, year))) out.push('subjects/');
  if (writeIfChanged('explore/index.html', explorePage(registry, year))) out.push('explore/');
  if (writeIfChanged('sitemap.xml', sitemap(registry, date, cur.site || {}))) out.push('sitemap.xml');
  for (const [rel, html] of aboutPages(registry, year, cur)) if (writeIfChanged(rel, html)) out.push(rel.replace(/index\.html$/, ''));
  for (const [rel, html] of studyPages(registry, year, study, pageShell, esc, LABS.filter(isPublic), LESSONS)) if (writeIfChanged(rel, html)) out.push(rel);
  for (const [rel, html] of learnPages(registry, year, study)) if (writeIfChanged(rel, html)) out.push(rel.replace(/index\.html$/, ''));
  const nativeLabs = new Map(study.filter(i=>new URL(i.url).hostname==='knovay.com')
    .map(i=>[new URL(i.url).pathname.slice(1)+'index.html',i]));
  for (const [rel, html] of labPages(registry, year)) {
    const item = nativeLabs.get(rel);
    if (writeIfChanged(rel,item ? attachLab(html,item) : html)) out.push(rel.replace(/index\.html$/, ''));
    nativeLabs.delete(rel);
  }
  if (nativeLabs.size) throw Error('Missing Atlas pages ' + [...nativeLabs.keys()].join(', '));
  for (const [rel, html] of devLessonPages(registry, year)) if (writeIfChanged(rel, html)) out.push(rel.replace(/index\.html$/, ''));
  const { html, missing } = fillRegions(read('index.html'), homeRegions(registry, year, cur));
  const REQUIRED = ['csp', 'head', 'header', 'footer', 'scripts', 'jsonld', 'labs', 'labs-heading', 'flagships', 'subjects', 'paths', 'la-routes', 'atlas-sections', 'atlas-count'];
  const missingRequired = missing.filter((m) => REQUIRED.includes(m));
  if (missingRequired.length) { console.error('index.html is missing regions:', missingRequired.join(', ')); process.exit(1); }
  if (writeIfChanged('index.html', html)) out.push('index.html');
  if (VERIFY) {
    if (stale.length) { console.error(`generated files are out of date (run npm run build and commit): ${stale.join(', ')}`); process.exit(1); }
    console.log('generated files are up to date');
    return;
  }
  console.log(out.length ? 'wrote ' + out.join(', ') : 'no changes');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main();
