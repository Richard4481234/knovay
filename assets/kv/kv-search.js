/* Knovay search engine: a small client-side index over data/registry.json.
   No dependencies and no server. Handles synonyms and abbreviations, plurals, typos (edit distance),
   prefixes for search-as-you-type, field weighting, filters, highlights, related searches, and
   says plainly when a topic is planned rather than available.
   Browser global: window.KvSearch. CommonJS export for tests (tests/unit/search.test.mjs). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.KvSearch = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var STOP = {};
  ('a an the of and or to in on for with by at from is are was be do does did how why what when which who ' +
   'show me my i it its this that these those explain explained explaining about understand help learn learning ' +
   'visualize visualise visualization visualisation see work works working interactive simulation simulations simulator ' +
   'explorer explorers lab labs experiment experiments tool tools online free').split(' ').forEach(function (w) { STOP[w] = 1; });

  var CHAR_MAP = { '²': '2', '³': '3', '¹': '1', '′': "'", '⟂': ' perpendicular ', '⊥': ' perpendicular ',
    'π': ' pi ', 'θ': ' theta ', '∑': ' sum ', '∫': ' integral ', '·': ' ', '×': ' times ', '−': '-' };

  function normalize(s) {
    s = String(s == null ? '' : s);
    s = s.replace(/[²³¹′⟂⊥πθ∑∫·×−]/g, function (c) { return CHAR_MAP[c]; });
    if (s.normalize) s = s.normalize('NFKD').replace(/[̀-ͯ]/g, '').normalize('NFC');
    s = s.toLowerCase().replace(/[‘’'`´]/g, '').replace(/&/g, ' and ');
    return s.replace(/ß/g,'ss').replace(/œ/g,'oe').replace(/[^a-z0-9\u3040-\u30ff\u3400-\u9fff]+/g, ' ').trim();
  }
  function stem(t) {
    if (t.length > 4 && /ies$/.test(t)) return t.slice(0, -3) + 'y';
    if (t.length > 4 && /(ches|shes|xes|sses)$/.test(t)) return t.slice(0, -2);
    if (t.length > 3 && /s$/.test(t) && !/(ss|us|is)$/.test(t)) return t.slice(0, -1);
    return t;
  }
  function tokens(s, keepStop) {
    var out = [];
    normalize(s).split(' ').forEach(function (t) { if (t && (keepStop || !STOP[t])) out.push(t); });
    return out;
  }
  // Damerau-Levenshtein distance with an early exit above max.
  function editDistance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev2 = null, prev = [], cur, i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i]; var rowMin = i;
      for (j = 1; j <= b.length; j++) {
        var cost = a[i - 1] === b[j - 1] ? 0 : 1;
        var v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
        if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
        cur[j] = v; if (v < rowMin) rowMin = v;
      }
      if (rowMin > max) return max + 1;
      prev2 = prev; prev = cur;
    }
    return prev[b.length];
  }
  function maxEdits(t) { return t.length >= 8 ? 2 : t.length >= 4 ? 1 : 0; }

  // Quality of query token q matching item token w: 1 exact, .9 same stem, .75 prefix, .55/.4 typo.
  function matchQuality(q, qs, w, ws, allowPrefix) {
    if (q === w) return 1;
    if (qs === ws) return 0.9;
    if (allowPrefix && q.length >= 2 && w.indexOf(q) === 0) return q.length >= 4 ? 0.8 : 0.7;
    var m = maxEdits(q);
    if (m && Math.abs(q.length - w.length) <= m) {
      var d = editDistance(q, w, m);
      if (d <= m) return d === 1 ? 0.55 : 0.4;
    }
    return 0;
  }

  var FIELDS = [['title', 10], ['keywords', 7], ['topic', 4], ['subjectNames', 4], ['product', 3], ['description', 2]];

  function create(registry, opts) {
    opts = opts || {};
    var items = registry.items || registry;
    var synonyms = {};
    var raw = registry.synonyms || {};
    Object.keys(raw).forEach(function (k) {
      if (k.charAt(0) === '$') return;
      synonyms[k.toLowerCase()] = raw[k];
    });
    var planned = (registry.planned || []).filter(function (p) { return p && p.terms; }).map(function (p) {
      return { label: p.label, subject: p.subject || null, terms: p.terms.map(normalize) };
    });
    var subjectName = {};
    var subjectNorm = {};
    (registry.subjects || []).forEach(function (s) { subjectName[s.slug] = s.name; subjectNorm[normalize(s.name)] = 1; });

    var docs = items.map(function (it, idx) {
      var f = {
        title: it.title, keywords: (it.keywords || []).join(' ') + (typeof window !== 'undefined' && window.KvI18n ? ' ' + window.KvI18n.aliases(it.title, it.topic) : ''), topic: it.topic || '',
        subjectNames: (it.subjects || []).map(function (s) { return subjectName[s] || s; }).join(' '),
        product: it.productName || '', description: (it.description || '') + ' ' + (it.summary || '')
      };
      var toks = {}, stems = {}, norm = {};
      FIELDS.forEach(function (fw) {
        var t = tokens(f[fw[0]], true);
        toks[fw[0]] = t; stems[fw[0]] = t.map(stem); norm[fw[0]] = ' ' + normalize(f[fw[0]]) + ' ';
      });
      // Guided lessons rank a little below the simulation they are built on, so "Pythagorean theorem" opens the explorer first.
      return { item: it, idx: idx, toks: toks, stems: stems, norm: norm, w: it.type === 'lesson' ? 0.6 : 1 };
    });

    // Expand a query into groups: each group is one query term plus its alternatives (all must find a match).
    function parse(query) {
      var lower = String(query || '').toLowerCase();
      var extra = [];
      Object.keys(synonyms).forEach(function (k) {
        if (/[^a-z0-9]/.test(k) && lower.indexOf(k) >= 0) { lower = lower.split(k).join(' '); extra.push(k); }
      });
      var qt = tokens(lower);
      var groups = qt.map(function (t) {
        var alts = [t];
        (synonyms[t] || []).forEach(function (s) { tokens(s).forEach(function (x) { if (alts.indexOf(x) < 0) alts.push(x); }); });
        return { term: t, alts: alts };
      });
      extra.forEach(function (k) {
        var alts = []; synonyms[k].forEach(function (s) { tokens(s).forEach(function (x) { if (alts.indexOf(x) < 0) alts.push(x); }); });
        if (alts.length) groups.push({ term: k, alts: alts });
      });
      return { groups: groups, phrase: normalize(qt.join(' ')) };
    }

    function scoreDoc(doc, groups, phrase, prefixLast) {
      var total = 0, matched = 0;
      for (var g = 0; g < groups.length; g++) {
        var grp = groups[g], best = 0, fieldsHit = 0, isLast = g === groups.length - 1;
        for (var a = 0; a < grp.alts.length; a++) {
          var q = grp.alts[a], qs = stem(q), altW = a === 0 ? 1 : 0.9;
          for (var f = 0; f < FIELDS.length; f++) {
            var name = FIELDS[f][0], wgt = FIELDS[f][1], tk = doc.toks[name], st = doc.stems[name], fb = 0;
            for (var i = 0; i < tk.length; i++) {
              var m = matchQuality(q, qs, tk[i], st[i], prefixLast ? isLast : q.length >= 3);
              if (m > fb) fb = m;
              if (fb === 1) break;
            }
            if (fb) { fieldsHit++; if (fb * wgt * altW > best) best = fb * wgt * altW; }
          }
        }
        if (best > 0) { matched++; total += best + Math.min(fieldsHit - 1, 3) * 0.5; }
      }
      if (!matched) return null;
      if (phrase && phrase.indexOf(' ') > 0) {
        if (doc.norm.title.indexOf(' ' + phrase + ' ') >= 0) total += 15;
        else if (doc.norm.title.indexOf(' ' + phrase) >= 0) total += 10;
        else if (doc.norm.keywords.indexOf(' ' + phrase + ' ') >= 0) total += 8;
      } else if (phrase && doc.norm.title === ' ' + phrase + ' ') total += 6;
      return { score: total * doc.w, matched: matched };
    }

    function passes(it, filters) {
      if (!filters) return true;
      if (filters.subject && (it.subjects || []).indexOf(filters.subject) < 0) return false;
      if (filters.product && it.product !== filters.product) return false;
      if (filters.level && it.level !== filters.level) return false;
      if (filters.type && it.typeGroup !== filters.type) return false;
      return true;
    }

    function plannedFor(query) {
      var n = ' ' + normalize(query) + ' ', hits = [];
      var qset = {}; tokens(query).forEach(function (t) { qset[stem(t)] = 1; });
      planned.forEach(function (p) {
        for (var i = 0; i < p.terms.length; i++) {
          var term = p.terms[i];
          if (n.indexOf(' ' + term + ' ') >= 0 || (term.indexOf(' ') < 0 && qset[stem(term)])) { hits.push({ label: p.label, subject: p.subject }); break; }
        }
      });
      return hits;
    }

    function highlight(text, groups, prefixLast) {
      var ranges = [], re = /[A-Za-z0-9À-ɏ²³']+/g, m;
      if (!text || !groups.length) return ranges;
      while ((m = re.exec(text))) {
        var w = normalize(m[0]).replace(/ /g, ''); if (!w) continue;
        var ws = stem(w), hit = false;
        for (var g = 0; g < groups.length && !hit; g++) for (var a = 0; a < groups[g].alts.length && !hit; a++) {
          var q = groups[g].alts[a];
          if (q.length < 2) continue;
          if (matchQuality(q, stem(q), w, ws, prefixLast ? g === groups.length - 1 : q.length >= 3) >= 0.55) hit = true;
        }
        if (hit) ranges.push([m.index, m.index + m[0].length]);
      }
      return ranges;
    }

    // Ranking depends only on the indexed document and the parsed query.
    // Reuse it for refinements, backspacing, and the partial-match pass.
    // Keep filters, result objects and highlights out of this per-index cache.
    var recentScores = new Map();
    function scoresFor(parsed, prefixLast) {
      var key = JSON.stringify([parsed.phrase, parsed.groups, prefixLast]);
      var scores = recentScores.get(key);
      if (scores) recentScores.delete(key);
      else scores = new Array(docs.length);
      if (key.length <= 2048) {
        recentScores.set(key, scores);
        if (recentScores.size > 16) recentScores.delete(recentScores.keys().next().value);
      }
      return scores;
    }

    function search(query, o) {
      o = o || {};
      var filters = o.filters || null, limit = o.limit || 50, prefixLast = o.prefix !== false;
      var p = parse(query), groups = p.groups;
      var out = { query: query, results: [], planned: [], related: [], mode: 'all', total: 0 };
      if (!groups.length) {
        if (String(query || '').trim()) { out.planned = plannedFor(query); return out; }
        // Browse mode: no query, just filters, in registry order.
        var all = docs.filter(function (d) { return passes(d.item, filters); });
        out.total = all.length; out.mode = 'browse';
        out.results = all.slice(0, limit).map(function (d) { return { item: d.item, score: 0, hl: { title: [], description: [] } }; });
        return out;
      }
      var scores = scoresFor(p, prefixLast);
      function score(d) {
        if (scores[d.idx] === undefined) scores[d.idx] = scoreDoc(d, groups, p.phrase, prefixLast);
        return scores[d.idx];
      }
      var scored = [];
      docs.forEach(function (d) {
        if (!passes(d.item, filters)) return;
        var s = score(d);
        if (s && s.matched === groups.length) scored.push({ d: d, s: s.score });
      });
      if (!scored.length && groups.length > 1) {
        out.mode = 'any';
        var need = Math.ceil(groups.length / 2);
        docs.forEach(function (d) {
          if (!passes(d.item, filters)) return;
          var s = score(d);
          if (s && s.matched >= need) scored.push({ d: d, s: s.score * s.matched / groups.length });
        });
      }
      scored.sort(function (x, y) { return y.s - x.s || x.d.idx - y.d.idx; });
      // Drop weak tails: anything scoring under a fifth of the best is noise from typo matching.
      if (scored.length) { var top = scored[0].s; scored = scored.filter(function (r) { return r.s >= top * 0.2; }); }
      out.total = scored.length;
      out.results = scored.slice(0, limit).map(function (r) {
        return { item: r.d.item, score: +r.s.toFixed(2), hl: { title: highlight(r.d.item.title, groups, prefixLast), description: highlight(r.d.item.description, groups, prefixLast) } };
      });
      out.planned = plannedFor(query);
      // Related searches: subjects and topics of the top results that the query did not name.
      var seen = {}, rel = [];
      out.results.slice(0, 8).forEach(function (r) {
        (r.item.subjects || []).forEach(function (s) {
          if (!seen['s:' + s] && subjectName[s]) { seen['s:' + s] = 1; rel.push({ kind: 'subject', slug: s, label: subjectName[s] }); }
        });
        var nt = r.item.topic ? normalize(r.item.topic) : '';
        if (nt && !seen['t:' + nt] && nt !== p.phrase && !subjectNorm[nt]) { seen['t:' + nt] = 1; rel.push({ kind: 'query', label: r.item.topic }); }
      });
      out.related = rel.slice(0, 5);
      return out;
    }

    return { search: search, size: docs.length, normalize: normalize, plannedFor: plannedFor };
  }

  return { create: create, normalize: normalize, tokens: tokens, stem: stem, editDistance: editDistance };
});
