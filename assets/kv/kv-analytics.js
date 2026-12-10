/* Knovay analytics foundation (Milestone 1.5): a small, privacy-first event layer. OFF by default.

   What it is: a fixed list of events with fixed, coarse properties (docs/ANALYTICS.md). Pages call
   window.kvTrack(name, props); this file checks the event against the schema and hands it to a sink.
   What it never does: send anything anywhere unless a sink is explicitly enabled; record raw search text,
   names, emails, URLs with query strings, user agents, IP-derived data, or any identifier that follows a
   person between visits. Search is described only by counts, length bucket and, when the words match a topic
   Knovay already knows about (a registry subject or a planned topic), that topic's id.

   Sinks: 'off' (default, nothing happens), 'debug' (kept in window.__kvEvents and printed to the console, for
   local testing). A real aggregate sink (for example per-day counters with no per-person rows) is not built:
   it needs the owner's approval and a consent decision first (docs/ANALYTICS.md).
   Enable debug locally with ?kv-analytics=debug (kept for the tab only). */
(function () {
  'use strict';
  var BUCKET = function (n, edges) { for (var i = 0; i < edges.length; i++) if (n <= edges[i]) return (i ? edges[i - 1] + 1 : 0) + '-' + edges[i]; return '>' + edges[edges.length - 1]; };
  var ID = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)?$/;      // registry ids: product/slug
  var PRODUCT = { knovay: 1, geoproof: 1, physica: 1, calculo: 1, uil: 1, games: 1 };
  // name → { prop: validator }  (validators return the cleaned value or undefined to reject)
  var oneOf = function (list) { return function (v) { return list.indexOf(v) >= 0 ? v : undefined; }; };
  var id = function (v) { return typeof v === 'string' && v.length <= 80 && ID.test(v) ? v : undefined; };
  var bucket = function (edges) { return function (v) { return typeof v === 'number' && isFinite(v) && v >= 0 ? BUCKET(Math.round(v), edges) : undefined; }; };
  var SCHEMA = {
    simulation_opened:   { resource: id, product: oneOf(Object.keys(PRODUCT)), from: oneOf(['search', 'explore', 'subject', 'home', 'lab', 'direct']) },
    first_interaction:   { resource: id, seconds: bucket([2, 5, 10, 30, 60, 300]) },
    search_performed:    { surface: oneOf(['explore', 'palette', 'header']), results: bucket([0, 1, 5, 20, 100]), length: bucket([3, 10, 25, 60]), topic: id },
    search_no_results:   { surface: oneOf(['explore', 'palette', 'header']), topic: id, planned: oneOf([true, false]) },
    result_selected:     { surface: oneOf(['explore', 'palette', 'header']), resource: id, rank: bucket([1, 3, 10, 50]) },
    experiment_completed:{ resource: id, kind: oneOf(['launch', 'proof-step', 'quiz', 'game', 'practice-set']) },
    resource_shared:     { resource: id, method: oneOf(['copy-link', 'share-sheet']) },
    return_visit:        { days: bucket([0, 1, 7, 30, 90]) },
  };
  function clean(name, props) {
    var spec = SCHEMA[name]; if (!spec) return null;
    var out = {};
    for (var k in props) {
      if (!Object.prototype.hasOwnProperty.call(props, k)) continue;
      if (!spec[k]) return null;                         // unknown property: reject the whole event
      var v = spec[k](props[k]); if (v === undefined) return null;
      out[k] = v;
    }
    return out;
  }
  function sink() {
    try {
      var q = /[?&]kv-analytics=(off|debug)\b/.exec(location.search);
      if (q) sessionStorage.setItem('kv:analytics', q[1]);
      return sessionStorage.getItem('kv:analytics') || 'off';
    } catch (e) { return 'off'; }
  }
  var mode = sink();
  window.__kvEvents = window.__kvEvents || [];
  window.kvTrack = function (name, props) {
    var e = clean(name, props || {});
    if (!e) { if (mode === 'debug' && window.console) console.warn('[kv-analytics] rejected', name, props); return false; }
    if (mode === 'off') return true;
    var rec = { event: name, props: e, day: new Date().toISOString().slice(0, 10) };   // a day, not a timestamp
    window.__kvEvents.push(rec);
    if (window.console) console.info('[kv-analytics]', name, e);
    return true;
  };
  window.kvTrack.schema = SCHEMA;
  window.kvTrack.mode = function () { return mode; };
  // Return visits: only the date of the previous visit is kept on this device, and only when a sink is on;
  // what is reported is the gap bucket. Nothing identifies the device.
  if (mode !== 'off') {
    try {
      var last = localStorage.getItem('kv:last-visit'), today = new Date().toISOString().slice(0, 10);
      if (last && last !== today) window.kvTrack('return_visit', { days: Math.round((Date.parse(today) - Date.parse(last)) / 864e5) });
      localStorage.setItem('kv:last-visit', today);
    } catch (e) { /* storage blocked */ }
  }
})();
