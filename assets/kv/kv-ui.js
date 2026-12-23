if (typeof window !== 'undefined' && window.parent !== window && new URLSearchParams(window.location.search).get('study') === '1') {
  document.documentElement.classList.add('ks-embedded');
  document.addEventListener('click', function (event) {
    const link = event.target.closest('a[href]');
    if (link && /^https?:$/.test(link.protocol) && (link.origin !== location.origin || link.pathname !== location.pathname)) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
  }, true);
}
/* Knovay shared UI: header menu, color theme toggle, and site-wide search
   (a search palette opened from the header, "/" or Ctrl/Cmd+K, and inline search-as-you-type fields).
   Needs kv-search.js. The registry is fetched only when someone starts searching. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  function $(s, r) { return (r || doc).querySelector(s); }
  function $all(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------------- registry and index (loaded on demand, once) ---------------- */
  var regPromise = null;
  function loadIndex() {
    if (!regPromise) {
      regPromise = fetch('/data/registry.json', { credentials: 'omit' })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (reg) { window.KvRegistry = reg; return window.KvSearch.create(reg); });
      regPromise.catch(function () { regPromise = null; });
    }
    return regPromise;
  }
  window.KvLoadIndex = loadIndex;

  /* ---------------- recent searches (this browser only) ---------------- */
  var RKEY = 'kv:recent-searches';
  function recent() { try { var a = JSON.parse(localStorage.getItem(RKEY) || '[]'); return Array.isArray(a) ? a.filter(function (x) { return typeof x === 'string'; }).slice(0, 6) : []; } catch (e) { return []; } }
  function remember(q) {
    q = String(q || '').trim(); if (q.length < 2) return;
    var a = recent().filter(function (x) { return x.toLowerCase() !== q.toLowerCase(); }); a.unshift(q);
    try { localStorage.setItem(RKEY, JSON.stringify(a.slice(0, 6))); } catch (e) { /* storage unavailable */ }
  }
  function clearRecent() { try { localStorage.removeItem(RKEY); } catch (e) { /* ignore */ } }
  window.KvRecent = { list: recent, add: remember, clear: clearRecent };

  /* ---------------- shared rendering helpers ---------------- */
  function mark(text, ranges) {
    // Character offsets in an English title do not apply to its translation.
    if (window.KvI18n && window.KvI18n.t(text) !== text) return esc(text);
    if (!ranges || !ranges.length) return esc(text);
    var out = '', at = 0;
    ranges.forEach(function (r) { out += esc(text.slice(at, r[0])) + '<mark>' + esc(text.slice(r[0], r[1])) + '</mark>'; at = r[1]; });
    return out + esc(text.slice(at));
  }
  function subjectName(slug) { var r = window.KvRegistry, s = r && r.subjects.filter(function (x) { return x.slug === slug; })[0]; return s ? s.name : ''; }
  window.KvRender = { esc: esc, mark: mark, subjectName: subjectName };

  /* ---------------- combobox: search-as-you-type over a text input ---------------- */
  var uid = 0;
  function attachCombobox(opts) {
    var input = opts.input, list = opts.list, popup = opts.popup || list, form = opts.form;
    var active = -1, options = [], seq = 0, lastQuery = null;
    input.setAttribute('role', 'combobox'); input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-controls', list.id); input.setAttribute('aria-expanded', 'false');
    function open(v) { popup.hidden = !v; input.setAttribute('aria-expanded', v ? 'true' : 'false'); if (!v) setActive(-1); }
    function setActive(i) {
      options.forEach(function (o, k) { o.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
      active = i;
      if (i >= 0 && options[i]) { input.setAttribute('aria-activedescendant', options[i].id); options[i].scrollIntoView({ block: 'nearest' }); }
      else input.removeAttribute('aria-activedescendant');
    }
    function go(href, q) { if (q) remember(q); window.location.href = href; }
    function exploreHref(q) { return '/explore/?q=' + encodeURIComponent(q); }
    function render(html) {
      list.innerHTML = html;
      options = $all('[role="option"]', list);
      options.forEach(function (o, k) {
        o.addEventListener('mousedown', function (e) { e.preventDefault(); });
        o.addEventListener('click', function () { activate(o); });
        o.addEventListener('mousemove', function () { if (active !== k) setActive(k); });
      });
      var clr = $('[data-kv-clear-recent]', list);
      if (clr) { clr.addEventListener('mousedown', function (e) { e.preventDefault(); }); clr.addEventListener('click', function () { clearRecent(); update(true); input.focus(); }); }
      setActive(-1); open(true);
    }
    function activate(o) {
      var q = input.value.trim();
      if (o.hasAttribute('data-q')) { input.value = o.getAttribute('data-q'); update(true); return; }
      go(o.getAttribute('data-href'), q || null);
    }
    function option(inner, attrs) { return '<li role="option" id="' + list.id + '-o' + (uid++) + '" aria-selected="false" ' + attrs + '>' + inner + '</li>'; }
    function update(force) {
      var q = input.value;
      if (!force && q === lastQuery) return; lastQuery = q;
      var my = ++seq;
      if (!q.trim()) {
        var rec = recent();
        if (!rec.length) { open(false); list.innerHTML = ''; options = []; return; }
        render('<li class="kv-results-group" role="presentation"><span>Recent searches</span><button type="button" data-kv-clear-recent>Clear</button></li>' +
          rec.map(function (r) { return option('<span class="kv-result" style="grid-template-columns:1fr"><span class="kv-result-title">' + esc(r) + '</span></span>', 'data-q="' + esc(r) + '"'); }).join(''));
        return;
      }
      if (!window.KvSearch) return;
      render('<li class="kv-results-empty" role="presentation"><span class="kv-loading">Loading search…</span></li>');
      loadIndex().then(function (idx) {
        if (my !== seq) return;
        var res = idx.search(q, { limit: opts.limit || 7 });
        var html = '';
        res.planned.forEach(function (p) {
          html += '<li class="kv-results-empty" role="presentation"><b>' + esc(p.label) + ' is planned but not available yet.</b> ' + (res.results.length ? 'These are the closest matches available now.' : 'Nothing on Knovay covers it today.') + '</li>';
        });
        res.results.forEach(function (r) {
          var it = r.item, meta = '<span>' + esc(it.productName) + '</span>' + (it.subjects[0] ? '<span>' + esc(subjectName(it.subjects[0])) + '</span>' : '') + (it.level ? '<span>' + esc(it.level) + '</span>' : '');
          html += option('<span class="kv-result" data-product="' + it.product + '"><span class="kv-result-thumb"><img src="' + esc(it.thumbnail) + '" alt="" width="56" height="28"></span><span class="kv-result-title">' + mark(it.title, r.hl.title) + '</span><span class="kv-result-meta">' + meta + '</span></span>', 'data-href="' + esc(it.url) + '"');
        });
        if (!res.results.length && !res.planned.length) {
          html += '<li class="kv-results-empty" role="presentation">No matches for <b>“' + esc(q.trim()) + '”</b>. Try a shorter or more general word, or <a href="/subjects/">browse by subject</a>.</li>';
        }
        if (res.total > res.results.length || res.results.length) {
          html += option('<span class="kv-result" style="grid-template-columns:1fr"><span class="kv-result-title" style="color:var(--kv-link)">' + (res.total > res.results.length ? 'See all ' + res.total + ' results with filters' : 'Open in Explore with filters') + '</span></span>', 'data-href="' + esc(exploreHref(q.trim())) + '"');
        }
        render(html);
      }, function () {
        if (my !== seq) return;
        render('<li class="kv-results-empty" role="presentation">Search could not load. Check your connection and try again, or <a href="/subjects/">browse by subject</a>.</li>');
      });
    }
    var t;
    input.addEventListener('input', function () { clearTimeout(t); t = setTimeout(update, 60); });
    input.addEventListener('focus', function () { if (window.KvSearch) loadIndex().catch(function () {}); update(true); });
    input.addEventListener('blur', function () { setTimeout(function () { if (doc.activeElement !== input) open(false); }, 120); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); if (popup.hidden) update(true); setActive(Math.min(options.length - 1, active + 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(-1, active - 1)); }
      else if (e.key === 'Enter') {
        if (active >= 0 && options[active]) { e.preventDefault(); activate(options[active]); }
        else if (input.value.trim()) remember(input.value);
      } else if (e.key === 'Escape') {
        if (!popup.hidden && options.length) { e.preventDefault(); e.stopPropagation(); open(false); }
        else if (opts.onEscape) opts.onEscape(e);
      }
    });
    if (form) form.addEventListener('submit', function (e) {
      var q = input.value.trim();
      if (!q) { e.preventDefault(); input.focus(); return; }
      remember(q);
    });
    return { update: update, close: function () { open(false); } };
  }
  window.KvCombobox = attachCombobox;

  /* ---------------- search palette (dialog) ---------------- */
  var palette = null, opener = null;
  function buildPalette() {
    var d = doc.createElement('dialog');
    d.className = 'kv-palette'; d.setAttribute('aria-label', 'Search Knovay');
    d.innerHTML = '<form action="/explore/" method="get" role="search"><label class="kv-visually-hidden" for="kv-pal-q">Search Knovay</label>' +
      '<div class="kv-search-box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>' +
      '<input id="kv-pal-q" name="q" type="search" autocomplete="off" spellcheck="false" placeholder="Search simulations, games and contests">' +
      '<button class="kv-iconbtn" type="button" data-kv-pal-close>Close<span class="kv-visually-hidden"> search</span></button></div>' +
      '<div><ul class="kv-results" id="kv-pal-list" role="listbox" aria-label="Search results" hidden></ul></div>' +
      '<div class="kv-results-foot"><span>↑ ↓ to move, Enter to open, Esc to close</span><a href="/subjects/">Browse by subject</a></div></form>';
    doc.body.appendChild(d);
    var input = $('#kv-pal-q', d), list = $('#kv-pal-list', d);
    attachCombobox({ input: input, list: list, popup: list, form: $('form', d), limit: 8, onEscape: function () { d.close(); } });
    $('[data-kv-pal-close]', d).addEventListener('click', function () { d.close(); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    d.addEventListener('close', function () { if (opener && opener.focus) opener.focus(); });
    return d;
  }
  function openPalette(from) {
    var exploreInput = $('[data-kv-explore] input[name="q"]');
    if (exploreInput) { exploreInput.focus(); exploreInput.select(); return; }
    if (typeof HTMLDialogElement === 'undefined') { window.location.href = '/explore/'; return; }
    palette = palette || buildPalette();
    opener = from || doc.activeElement;
    if (!palette.open) palette.showModal();
    var i = $('#kv-pal-q', palette); i.focus(); i.select();
    i.dispatchEvent(new Event('focus'));
  }
  window.KvOpenSearch = openPalette;
  $all('[data-kv-search-open]').forEach(function (a) { a.addEventListener('click', function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); openPalette(a); }); });
  doc.addEventListener('keydown', function (e) {
    var t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    if ((e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) || ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K'))) {
      e.preventDefault(); openPalette(null);
    }
  });

  /* ---------------- inline search fields (homepage hero) ---------------- */
  $all('form[data-kv-combobox]').forEach(function (f) {
    var input = $('input[type="search"]', f), list = $('[role="listbox"]', f), popup = list.parentElement;
    attachCombobox({ input: input, list: list, popup: popup, form: f, limit: 7 });
  });

  /* ---------------- header menu (small screens) ---------------- */
  var menuBtn = $('.kv-menubtn'), nav = $('#kv-nav');
  if (menuBtn && nav) {
    function setMenu(v) { nav.classList.toggle('is-open', v); menuBtn.setAttribute('aria-expanded', v ? 'true' : 'false'); }
    menuBtn.addEventListener('click', function () { setMenu(!nav.classList.contains('is-open')); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); } });
    doc.addEventListener('click', function (e) { if (nav.classList.contains('is-open') && !nav.contains(e.target) && !menuBtn.contains(e.target)) setMenu(false); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  }

  /* ---------------- disclosure menus (the Labs menu in the header) ---------------- */
  Array.prototype.forEach.call(doc.querySelectorAll('[data-kv-disclosure]'), function (btn) {
    var panel = doc.getElementById(btn.getAttribute('aria-controls')); if (!panel) return;
    function set(v) { panel.hidden = !v; btn.setAttribute('aria-expanded', v ? 'true' : 'false'); }
    btn.addEventListener('click', function () { set(panel.hidden); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { set(false); btn.focus(); } });
    doc.addEventListener('click', function (e) { if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) set(false); });
    // leaving the menu with Tab closes it, so it never stays open behind the page
    panel.addEventListener('focusout', function (e) { if (!panel.hidden && e.relatedTarget && !panel.contains(e.relatedTarget) && e.relatedTarget !== btn) set(false); });
  });

  /* ---------------- shorter search placeholders on phones (the long one is cut off there) ---------------- */
  var shortPh = doc.querySelectorAll('[data-kv-short-placeholder]');
  if (shortPh.length && window.matchMedia) {
    var phQuery = matchMedia('(max-width: 560px)');
    var setPh = function () { Array.prototype.forEach.call(shortPh, function (i) { if (!i.hasAttribute('data-kv-long-placeholder')) i.setAttribute('data-kv-long-placeholder', i.placeholder); i.placeholder = phQuery.matches ? i.getAttribute('data-kv-short-placeholder') : i.getAttribute('data-kv-long-placeholder'); }); };
    setPh(); if (phQuery.addEventListener) phQuery.addEventListener('change', setPh);
  }

  /* ---------------- feedback box: opens itself when the address is #feedback ---------------- */
  var fbBox = $('#feedback-box');
  if (fbBox) {
    var openFb = function () { if (location.hash === '#feedback' && !fbBox.open) fbBox.open = true; };
    openFb(); window.addEventListener('hashchange', openFb);
  }

  /* ---------------- color theme: same kv_look cookie as knovay.com/settings/ ---------------- */
  var LABEL = { device: 'match device', light: 'light', dark: 'dark' };
  var temporaryLook;
  function look() {
    if (temporaryLook) return temporaryLook;
    var v = [];
    try {
      var m = doc.cookie.match(/(?:^|;\s*)kv_look=([^;]*)/);
      if (m) v = decodeURIComponent(m[1]).split('-');
    } catch (e) { /* Blocked cookies or an invalid saved value. */ }
    return { t: ['device', 'light', 'dark'].indexOf(v[0]) >= 0 ? v[0] : 'device', z: ['100', '112', '125'].indexOf(v[1]) >= 0 ? v[1] : '100' }; }
  function applyTheme(t) {
    var q = window.matchMedia && matchMedia('(prefers-color-scheme: dark)');
    if (t === 'device') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', t);
    if (t === 'dark' || (t === 'device' && q && q.matches)) root.setAttribute('data-dark', ''); else root.removeAttribute('data-dark');
  }
  function saveLook(t, z) {
    var host = location.hostname, dom = host === 'knovay.com' || /\.knovay\.com$/.test(host) ? '; Domain=knovay.com' : '';
    try {
      doc.cookie = 'kv_look=' + t + '-' + z + dom + '; Path=/; Max-Age=31536000; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
      if (look().t !== t) temporaryLook = {t:t,z:z};
    } catch (e) { temporaryLook = {t:t,z:z}; }
  }
  $all('[data-kv-theme]').forEach(function (b) {
    var label = $('[data-kv-theme-label]', b);
    function show() { var t = look().t; if (label) label.textContent = 'Color theme: ' + LABEL[t] + '. Activate to change.'; b.title = 'Color theme: ' + LABEL[t]; b.setAttribute('data-state', t); }
    show();
    b.addEventListener('click', function () {
      var L = look(), next = { device: 'light', light: 'dark', dark: 'device' }[L.t];
      saveLook(next, L.z); applyTheme(next); show();
    });
  });
})();
