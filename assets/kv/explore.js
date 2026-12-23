/* /explore/: full search with filters. The page ships with every resource already listed (so it works
   without JavaScript and is crawlable); this script turns it into instant search and keeps the URL in step
   (?q=&subject=&product=&type=&level=) so any view can be bookmarked or shared. */
(function () {
  'use strict';
  var doc = document, form = doc.querySelector('[data-kv-explore]'); if (!form) return;
  var R = window.KvRender, list = doc.querySelector('[data-kv-results]'), status = doc.querySelector('[data-kv-status]');
  var plannedBox = doc.querySelector('[data-kv-planned]'), relatedBox = doc.querySelector('[data-kv-related]');
  var input = form.elements.q, FIELDS = ['subject', 'product', 'type', 'level'];
  var LABEL = { simulation: 'simulations', game: 'games', practice: 'practice and contests', guide: 'guided paths' };

  function readURL() {
    var p = new URLSearchParams(location.search);
    input.value = p.get('q') || '';
    FIELDS.forEach(function (k) {
      var v = p.get(k) || '', f = form.elements[k];
      if (!f) return;
      if (f.tagName === 'SELECT') { f.value = Array.prototype.some.call(f.options, function (o) { return o.value === v; }) ? v : ''; }
      else Array.prototype.forEach.call(f, function (r) { r.checked = r.value === v; });
    });
  }
  function state() {
    var s = { q: input.value.trim() };
    FIELDS.forEach(function (k) { var f = form.elements[k]; s[k] = f ? (f.value || '') : ''; });
    return s;
  }
  function writeURL(s) {
    var p = new URLSearchParams();
    if (s.q) p.set('q', s.q);
    FIELDS.forEach(function (k) { if (s[k]) p.set(k, s[k]); });
    var url = location.pathname + (p.toString() ? '?' + p.toString() : '');
    if (url !== location.pathname + location.search) history.replaceState(null, '', url);
  }
  function card(r) {
    var it = r.item, subj = it.subjects[0] ? R.subjectName(it.subjects[0]) : '';
    var chips = (subj ? '<span class="kv-chip">' + R.esc(subj) + '</span>' : '') +
      (it.level ? '<span class="kv-chip kv-level" data-level="' + it.level + '">' + it.level + '</span>' : (it.product === 'uil' && it.gradeLevels ? '<span class="kv-chip">' + R.esc(it.gradeLevels[0]) + '</span>' : ''));
    return '<li class="kv-card" data-product="' + it.product + '" data-kv-id="' + R.esc(it.id) + '"><div class="kv-card-fig"><img src="' + R.esc(it.thumbnail) + '" alt="" loading="lazy" decoding="async" width="320" height="160"></div>' +
      '<div class="kv-card-body"><h2><a href="' + R.esc(it.url) + '">' + R.mark(it.title, r.hl.title) + '</a></h2><p>' + R.mark(it.description, r.hl.description) + '</p>' +
      '<div class="kv-card-meta"><span class="kv-card-product">' + R.esc(it.productName) + '</span>' + chips + (it.type === 'simulation' ? '<a class="ks-study-link" href="/study/?lab=' + R.esc(it.id) + '&amp;mode=learn" aria-label="Study ' + R.esc(it.title) + '">Study ↗</a>' : '') + '</div></div></li>';
  }
  function describe(s, n) {
    var bits = [];
    var ui = window.KvI18n;
    if (ui && ui.lang !== 'en') {
      // Translate the count and filter labels independently. A student's
      // query is literal text, even when it matches a translated label.
      bits.push(ui.t('Showing ' + n + (n === 1 ? ' resource.' : ' resources.')));
      if (s.q) bits.push('“' + s.q + '”');
      if (s.subject) bits.push(ui.t(R.subjectName(s.subject)));
      if (s.product) bits.push(ui.t(window.KvRegistry.products[s.product].name));
      if (s.type) bits.push(ui.t(s.type==='practice'?'Contest practice':LABEL[s.type]));
      if (s.level) bits.push(ui.t(s.level));
      return bits.join(' · ');
    }
    if (s.subject) bits.push('in ' + R.subjectName(s.subject));
    if (s.product) bits.push('from ' + window.KvRegistry.products[s.product].name);
    if (s.type) bits.push('(' + LABEL[s.type] + ')');
    if (s.level) bits.push('at ' + s.level.toLowerCase() + ' level');
    var where = bits.length ? ' ' + bits.join(' ') : '';
    if (!s.q) return 'Showing ' + n + (n === 1 ? ' resource' : ' resources') + where + '.';
    return n + (n === 1 ? ' result' : ' results') + ' for “' + s.q + '”' + where + '.';
  }
  // Privacy-first analytics (assets/kv/kv-analytics.js; off unless a sink is enabled): counts and buckets only,
  // never the words typed. A search is reported once typing has paused.
  var tt;
  function track(s, res) {
    if (!window.kvTrack || !s.q) return;
    clearTimeout(tt);
    tt = setTimeout(function () {
      var topic = (res.planned[0] && res.planned[0].subject) || s.subject || null;
      var p = { surface: 'explore', results: res.total, length: s.q.length }; if (topic) p.topic = topic;
      window.kvTrack('search_performed', p);
      if (!res.total) { var n = { surface: 'explore', planned: res.planned.length > 0 }; if (topic) n.topic = topic; window.kvTrack('search_no_results', n); }
    }, 1200);
  }
  list.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.kv-card a'); if (!a || !window.kvTrack) return;
    var li = a.closest('.kv-card'), rank = Array.prototype.indexOf.call(list.children, li) + 1;
    window.kvTrack('result_selected', { surface: 'explore', resource: li.getAttribute('data-kv-id'), rank: rank });
  });
  // Use the build's curated order only for the unfiltered catalog.
  var first = Array.prototype.map.call(list.querySelectorAll('.ks-study-link'), function (a) {
    return new URL(a.href).searchParams.get('lab');
  }).slice(0, 5);
  var idx = null;
  function run() {
    if (!idx) return;
    var s = state();
    var res = idx.search(s.q, { limit: 400, prefix: false, filters: { subject: s.subject, product: s.product, type: s.type, level: s.level } });
    writeURL(s);
    var rows = res.results;
    if (!s.q && !FIELDS.some(function (k) { return s[k]; })) {
      function rank(r) { var n = first.indexOf(r.item.id); return n < 0 ? first.length : n; }
      rows = rows.slice().sort(function (a, b) { return rank(a) - rank(b); });
    }
    list.innerHTML = rows.map(card).join('');
    status.setAttribute('translate','no');
    status.textContent = describe(s, res.total);
    track(s, res);
    var anyFilter = FIELDS.some(function (k) { return s[k]; });
    var html = '';
    res.planned.forEach(function (p) {
      html += '<p class="kv-notice kv-notice--planned"><b>' + R.esc(p.label) + ' is planned but not available yet.</b> ' + (res.total ? 'The results below are the closest matches available now.' : 'Nothing on Knovay covers it today.') + '</p>';
    });
    if (!res.total && !res.planned.length) {
      var noMatch = anyFilter ? 'No matches with these filters' : 'No matches';
      html += '<div class="kv-notice"><p style="margin:0 0 8px"><b>' + (window.KvI18n && window.KvI18n.lang !== 'en'
        ? R.esc(window.KvI18n.t(noMatch)) + (s.q ? ' <span translate="no">“' + R.esc(s.q) + '”</span>' : '')
        : 'No matches' + (s.q ? ' for “' + R.esc(s.q) + '”' : '') + (anyFilter ? ' with these filters' : '') + '.') + '</b></p>' +
        '<p style="margin:0">' + (anyFilter ? '<button class="kv-btn kv-btn--quiet" type="button" data-kv-clear style="min-height:36px;margin-right:12px">Clear filters</button>' : '') +
        'Try a shorter or more general word, check the spelling, or <a href="/subjects/">browse by subject</a>.</p></div>';
    }
    plannedBox.innerHTML = html;
    var clr = plannedBox.querySelector('[data-kv-clear]');
    if (clr) clr.addEventListener('click', function () { FIELDS.forEach(function (k) { var f = form.elements[k]; if (f.tagName === 'SELECT') f.value = ''; else Array.prototype.forEach.call(f, function (r) { r.checked = r.value === ''; }); }); run(); });
    relatedBox.innerHTML = s.q && res.related.length ? '<p style="margin-top:28px;color:var(--kv-text-2)">Related: ' + res.related.map(function (r) {
      return r.kind === 'subject' ? '<a href="/subjects/' + r.slug + '/">' + R.esc(r.label) + '</a>' : '<a href="/explore/?q=' + encodeURIComponent(r.label) + '">' + R.esc(r.label) + '</a>';
    }).join(', ') + '</p>' : '';
  }
  readURL();
  window.KvLoadIndex().then(function (i) { idx = i; run(); }, function () {
    plannedBox.innerHTML = '<p class="kv-notice kv-notice--error"><b>Search could not load.</b> Everything is still listed below; reload the page to try again.</p>';
  });
  var t;
  input.addEventListener('input', function () { clearTimeout(t); t = setTimeout(run, 120); });
  form.addEventListener('change', function (e) { if (e.target !== input) run(); });
  form.addEventListener('submit', function (e) { e.preventDefault(); if (input.value.trim()) window.KvRecent.add(input.value); run(); });
  window.addEventListener('popstate', function () { readURL(); run(); });
  window.addEventListener('kv:languagechange', function () {
    if(input.value.trim())run();
    else if(idx)status.textContent=describe(state(),list.children.length);
  });
})();
