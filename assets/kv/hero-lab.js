/* Homepage figure: three small working labs (geometry, calculus, physics), each a real computation
   with its model stated and a link to the full lab. Math lives in kv-math.js (unit-tested).
   No animation runs unless someone presses Launch; reduced-motion users get the final frame. */
(function () {
  'use strict';
  var M = window.KvMath; if (!M) return;
  var doc = document, NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || doc).querySelector(s); }
  function el(tag, attrs, parent) { var e = doc.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  // The stage is always light paper (like the labs' own figures), so it uses fixed light-theme colours.
  var INK = '#5F6B7D', LINE = '#D8DEE7';

  /* ---------------- tabs ---------------- */
  var tabs = Array.prototype.slice.call(doc.querySelectorAll('.kv-figure-tabs [role="tab"]'));
  var shown = {};
  function select(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab, panel = doc.getElementById(t.getAttribute('aria-controls'));
      t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; panel.hidden = !on;
    });
    var key = tab.id.replace('tab-', '');
    Array.prototype.forEach.call(doc.querySelectorAll('#lab-cap [data-cap]'), function (c) { c.hidden = c.getAttribute('data-cap') !== key; });
    var lab = $('#lab'); if (lab) lab.setAttribute('data-product', tab.getAttribute('data-product'));
    // Wait for a prediction or an explicit launch.
    if (!shown[key]) { shown[key] = true; if (key === 'calc') calc.render(); if (key === 'phys') phys.render(); }
    if (focus) tab.focus();
  }
  function renderAllIfNoTabs() { if (!tabs.length) { shown.calc = shown.phys = true; calc.render(); phys.render(); } }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { select(t); });
    t.addEventListener('keydown', function (e) {
      var j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (j === undefined) return; e.preventDefault(); select(tabs[(j + tabs.length) % tabs.length], true);
    });
  });

  /* ---------------- geometry: triangle angle sum ---------------- */
  var geo = (function () {
    var svg = $('#geo-stage'); if (!svg) return null;
    var W = 560, H = 300, PAD = 20, P = [{ x: 112, y: 250 }, { x: 452, y: 236 }, { x: 250, y: 62 }], NAMES = ['A', 'B', 'C'];
    var poly = $('.geo-side', svg), arcs = svg.querySelectorAll('.geo-arc'), labels = svg.querySelectorAll('.geo-lbl'), vtx = svg.querySelectorAll('.geo-vtx');
    var sum = $('#geo-sum'), live = $('#geo-live'), COLORS = ['#1F6FB2', '#0E8A67', '#A63D3D'];
    function arcPath(i, r) {
      var a = P[i], b = P[(i + 1) % 3], c = P[(i + 2) % 3];
      var t1 = Math.atan2(b.y - a.y, b.x - a.x), t2 = Math.atan2(c.y - a.y, c.x - a.x), d = t2 - t1;
      while (d <= -Math.PI) d += 2 * Math.PI; while (d > Math.PI) d -= 2 * Math.PI;
      return 'M' + a.x + ' ' + a.y + 'L' + (a.x + r * Math.cos(t1)).toFixed(1) + ' ' + (a.y + r * Math.sin(t1)).toFixed(1) + 'A' + r + ' ' + r + ' 0 0 ' + (d > 0 ? 1 : 0) + ' ' + (a.x + r * Math.cos(t1 + d)).toFixed(1) + ' ' + (a.y + r * Math.sin(t1 + d)).toFixed(1) + 'Z';
    }
    var degs = [60, 60, 60];
    function render() {
      poly.setAttribute('points', P.map(function (p) { return p.x.toFixed(1) + ',' + p.y.toFixed(1); }).join(' '));
      degs = M.wholeDegrees([0, 1, 2].map(function (i) { return M.triangleAngle(P, i); }));
      var gx = (P[0].x + P[1].x + P[2].x) / 3, gy = (P[0].y + P[1].y + P[2].y) / 3;
      for (var i = 0; i < 3; i++) {
        var r = Math.min(38, 0.32 * Math.min(Math.hypot(P[i].x - P[(i + 1) % 3].x, P[i].y - P[(i + 1) % 3].y), Math.hypot(P[i].x - P[(i + 2) % 3].x, P[i].y - P[(i + 2) % 3].y)));
        arcs[i].setAttribute('d', arcPath(i, r));
        vtx[i].setAttribute('cx', P[i].x); vtx[i].setAttribute('cy', P[i].y);
        var dx = P[i].x - gx, dy = P[i].y - gy, L = Math.hypot(dx, dy) || 1;
        labels[i].setAttribute('x', (P[i].x + dx / L * 28).toFixed(1)); labels[i].setAttribute('y', (P[i].y + dy / L * 28 + 6).toFixed(1));
        vtx[i].setAttribute('aria-label', 'Corner ' + NAMES[i] + ', angle ' + degs[i] + ' degrees. Drag it, or use the arrow keys.');
      }
      var bar = $('#geo-bar'); if (bar) Array.prototype.forEach.call(bar.children, function (seg, i) { seg.style.flex = '0 0 ' + (degs[i] / 1.8).toFixed(2) + '%'; });
      sum.innerHTML = degs.map(function (d, i) { return '<span style="border-bottom:3px solid ' + COLORS[i] + '"><var>' + NAMES[i] + '</var> = ' + d + '°</span>'; }).join(' + ') + ' = 180°';
    }
    function announce() { live.textContent = 'Angles ' + degs.join(', ') + ' degrees; total 180 degrees.'; }
    function moveTo(i, x, y) {
      var q = P.map(function (p) { return { x: p.x, y: p.y }; });
      q[i] = { x: Math.max(PAD, Math.min(W - PAD, x)), y: Math.max(PAD, Math.min(H - PAD, y)) };
      if (M.triangleArea(q) < 900) return; // keep it a real triangle
      P = q; render();
    }
    function toSvg(e) { var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); }
    var dragging = -1, demoStopped = false;
    Array.prototype.forEach.call(vtx, function (c, i) {
      function stopDemo() { demoStopped = true; }
      c.addEventListener('focus', stopDemo);
      c.addEventListener('pointerenter', stopDemo);
      c.addEventListener('pointerdown', function (e) { stopDemo(); dragging = i; c.style.cursor = 'grabbing'; c.setPointerCapture(e.pointerId); e.preventDefault(); });
      c.addEventListener('pointermove', function (e) { if (dragging !== i) return; var p = toSvg(e); moveTo(i, p.x, p.y); });
      function end() { if (dragging === i) { dragging = -1; c.style.cursor = ''; announce(); } }
      c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end); c.addEventListener('lostpointercapture', end);
      c.addEventListener('keydown', function (e) {
        var s = e.shiftKey ? 18 : 6, d = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
        if (!d) return; stopDemo(); e.preventDefault(); moveTo(i, P[i].x + d[0], P[i].y + d[1]);
      });
      c.addEventListener('keyup', function (e) { if (/^Arrow/.test(e.key)) announce(); });
    });
    render();
    // One-time demonstration that the corners move: corner C glides out and back while the sum stays 180°.
    function nudge() {
      if (reduce || demoStopped) return;
      var start = { x: P[2].x, y: P[2].y }, t0 = null, D = 1800;
      function step(ts) {
        if (demoStopped) return;
        if (t0 === null) t0 = ts;
        var k = Math.min(1, (ts - t0) / D), s = Math.sin(Math.PI * k);
        P[2] = { x: start.x + 90 * s, y: start.y + 26 * s }; render();
        if (k < 1) requestAnimationFrame(step); else { P[2] = start; render(); }
      }
      requestAnimationFrame(step);
    }
    return { render: render, nudge: nudge };
  })();

  /* ---------------- calculus: Riemann sums ---------------- */
  var calc = (function () {
    var svg = $('#calc-stage'); if (!svg) return { render: function () {} };
    var C = [1.5, 1.4, -0.9, 0.125], f = M.cubic(C), A = 0, B = 4, EXACT = M.cubicIntegral(C, A, B);
    var X0 = 48, X1 = 540, Y0 = 268, YMAX = 2.6, SY = (Y0 - 24) / YMAX, SX = (X1 - X0) / (B - A);
    var nIn = $('#calc-n'), nOut = $('#calc-n-out'), out = $('#calc-readout');
    var NAMES = { left: 'Left sum', right: 'Right sum', mid: 'Midpoint sum', trap: 'Trapezoid sum' };
    function px(x) { return X0 + (x - A) * SX; } function py(y) { return Y0 - y * SY; }
    var gAxes = el('g', {}, svg), gRects = el('g', {}, svg), curve = el('path', { fill: 'none', 'stroke-width': 3, 'stroke-linecap': 'round' }, svg);
    function axes() {
      gAxes.innerHTML = '';
      var ink = INK, line = LINE;
      for (var x = 0; x <= 4; x++) { el('line', { x1: px(x), x2: px(x), y1: py(0), y2: py(YMAX), stroke: line }, gAxes); var t = el('text', { x: px(x), y: Y0 + 20, 'text-anchor': 'middle', 'font-size': 13, fill: ink }, gAxes); t.textContent = x; }
      for (var y = 0; y <= 2; y += 1) { el('line', { x1: X0, x2: X1, y1: py(y), y2: py(y), stroke: line }, gAxes); var u = el('text', { x: X0 - 10, y: py(y) + 4, 'text-anchor': 'end', 'font-size': 13, fill: ink }, gAxes); u.textContent = y; }
      el('line', { x1: X0, x2: X1, y1: Y0, y2: Y0, stroke: ink, 'stroke-width': 1.5 }, gAxes);
    }
    var d = ''; for (var k = 0; k <= 200; k++) { var x = A + (B - A) * k / 200; d += (k ? 'L' : 'M') + px(x).toFixed(1) + ' ' + py(f(x)).toFixed(1); }
    curve.setAttribute('d', d);
    function method() { var m = doc.querySelector('input[name="calc-m"]:checked'); return m ? m.value : 'left'; }
    function render() {
      axes();
      curve.setAttribute('stroke', '#0E8A67');
      var n = +nIn.value, m = method(), R = M.riemann(f, A, B, n, m);
      nOut.textContent = n;
      gRects.innerHTML = '';
      R.rects.forEach(function (r) {
        var attrs = { fill: 'rgba(14,138,103,.18)', stroke: '#0E8A67', 'stroke-width': n > 24 ? 0.6 : 1.2 };
        if (m === 'trap') el('path', Object.assign({ d: 'M' + px(r.x0) + ' ' + py(0) + 'L' + px(r.x0) + ' ' + py(r.hl) + 'L' + px(r.x1) + ' ' + py(r.hr) + 'L' + px(r.x1) + ' ' + py(0) + 'Z' }, attrs), gRects);
        else el('rect', Object.assign({ x: px(r.x0), y: Math.min(py(r.h), py(0)), width: Math.max(0, px(r.x1) - px(r.x0)), height: Math.abs(py(r.h) - py(0)) }, attrs), gRects);
      });
      var err = R.sum - EXACT;
      out.innerHTML = '<span>' + NAMES[m] + ' with ' + n + ' ' + (n === 1 ? 'piece' : 'pieces') + ': <span class="kv-math">' + M.fmt(R.sum, 4) + '</span></span>' +
        '<span>Exact: <span class="kv-math">∫₀⁴ <var>f</var>(<var>x</var>) d<var>x</var> = ' + M.fmt(EXACT, 0) + '</span></span>' +
        '<span>Error: <span class="kv-math">' + (err >= 0 ? '+' : '') + M.fmt(err, 4) + '</span></span>';
    }
    nIn.addEventListener('input', function () { touched = true; render(); });
    Array.prototype.forEach.call(doc.querySelectorAll('input[name="calc-m"]'), function (r) { r.addEventListener('change', render); });
    var touched = false;
    // One-time demonstration: add rectangles from 2 to 16 so the sum visibly closes in on the exact area.
    function refine() {
      if (reduce || touched) return;
      var n = 2;
      (function tick() { if (touched) return; nIn.value = n; render(); if (n < 16) { n++; setTimeout(tick, 140); } })();
    }
    return { render: render, refine: refine };
  })();

  /* ---------------- physics: ideal projectile ---------------- */
  var phys = (function () {
    var svg = $('#phys-stage'); if (!svg) return { render: function () {} };
    var G = 9.81, X0 = 44, Y0 = 268, S = 5.0; // pixels per metre, same on both axes
    var vIn = $('#phys-v'), aIn = $('#phys-a'), vOut = $('#phys-v-out'), aOut = $('#phys-a-out'), out = $('#phys-readout'), go = $('#phys-go');
    var gAxes = el('g', {}, svg), path = el('path', { fill: 'none', stroke: '#985000', 'stroke-width': 3, 'stroke-linecap': 'round' }, svg);
    var apex = el('circle', { r: 5, fill: '#F2B632', stroke: '#12305A', 'stroke-width': 1.5 }, svg);
    var ball = el('circle', { r: 8, fill: '#985000', stroke: '#fff', 'stroke-width': 2, cx: X0, cy: Y0 }, svg);
    var raf = 0;
    var physLink = $('#lab-cap a[data-cap="phys"]'), baseLink = physLink.href;
    var answer = $('#phys-answer'), buttons = $('#phys-predict');
    function clearGuess() {
      answer.textContent = '';
      buttons.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    }
    buttons.addEventListener('click', function (event) {
      var b = event.target.closest('button'); if (!b) return;
      clearGuess(); b.setAttribute('aria-pressed', 'true');
      var v = Number(vIn.value), r = M.projectile(v, 30, G);
      answer.textContent = (b.dataset.guess === 'tie' ? 'Yes! ' : 'Try both shots. ') +
        'Both travel ' + M.fmt(r.range, 1) + ' m. The steeper shot stays in the air longer.';
      aIn.value = b.dataset.guess === '60' ? 60 : 30;
      launch();
    });
    vIn.addEventListener('input', clearGuess);
    function px(x) { return X0 + x * S; } function py(y) { return Y0 - y * S; }
    function axes() {
      gAxes.innerHTML = '';
      var ink = INK, line = LINE;
      for (var x = 0; x <= 100; x += 10) { el('line', { x1: px(x), x2: px(x), y1: py(0), y2: py(48), stroke: line }, gAxes); if (x % 20 === 0) { var t = el('text', { x: px(x), y: Y0 + 20, 'text-anchor': 'middle', 'font-size': 13, fill: ink }, gAxes); t.textContent = x + (x === 100 ? ' m' : ''); } }
      for (var y = 0; y <= 40; y += 10) { el('line', { x1: X0, x2: px(100), y1: py(y), y2: py(y), stroke: line }, gAxes); if (y) { var u = el('text', { x: X0 - 8, y: py(y) + 4, 'text-anchor': 'end', 'font-size': 13, fill: ink }, gAxes); u.textContent = y; } }
      el('line', { x1: X0 - 10, x2: px(100), y1: Y0, y2: Y0, stroke: ink, 'stroke-width': 2 }, gAxes);
    }
    function render() {
      cancelAnimationFrame(raf);
      axes();
      var v = +vIn.value, a = +aIn.value, R = M.projectile(v, a, G);
      physLink.href = baseLink + '#launch=' + [v,a,0,G,'ball'].join(',');
      $('#phys-compare').href = '/study/?lab=physica/projectile&mode=explore&compare=1#left=' + [v,30,0,G,'ball'].join(',') + '&right=' + [v,60,0,G,'ball'].join(',');
      vOut.textContent = v + ' m/s'; aOut.textContent = a + '°';
      var d = ''; for (var k = 0; k <= 80; k++) { var p = M.projectilePoint(v, a, G, R.time * k / 80); d += (k ? 'L' : 'M') + px(p.x).toFixed(1) + ' ' + py(Math.max(0, p.y)).toFixed(1); }
      path.setAttribute('d', d);
      apex.setAttribute('cx', px(R.range / 2)); apex.setAttribute('cy', py(R.height));
      ball.setAttribute('cx', X0); ball.setAttribute('cy', Y0);
      out.innerHTML = '<span>Range <span class="kv-math"><var>R</var> = <var>v</var>² sin 2<var>θ</var> / <var>g</var> = ' + M.fmt(R.range, 1) + ' m</span></span>' +
        '<span>Height <span class="kv-math"><var>H</var> = ' + M.fmt(R.height, 1) + ' m</span></span>' +
        '<span>Flight time <span class="kv-math"><var>T</var> = ' + M.fmt(R.time, 2) + ' s</span></span>';
      return R;
    }
    function launch() {
      var v = +vIn.value, a = +aIn.value, R = render();
      if (reduce) { ball.setAttribute('cx', px(R.range)); ball.setAttribute('cy', py(0)); return; }
      var t0 = null, dur = Math.max(900, R.time * 600); // real flight time, sped up but proportional
      function step(ts) {
        if (t0 === null) t0 = ts;
        var k = Math.min(1, (ts - t0) / dur), p = M.projectilePoint(v, a, G, R.time * k);
        ball.setAttribute('cx', px(p.x)); ball.setAttribute('cy', py(Math.max(0, p.y)));
        if (k < 1) raf = requestAnimationFrame(step);
      }
      raf = requestAnimationFrame(step);
    }
    vIn.addEventListener('input', render); aIn.addEventListener('input', render); go.addEventListener('click', launch);
    return { render: render };
  })();


  renderAllIfNoTabs();
  var labEl = $('#lab'), intro = labEl && labEl.getAttribute('data-intro');
  if (intro && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        var k = e.target.getAttribute('data-demo');
        if (k === 'geo' && geo) setTimeout(geo.nudge, 700);
        if (k === 'calc') calc.refine();

      });
    }, { threshold: 0.6 });
    Array.prototype.forEach.call(doc.querySelectorAll('[data-demo]'), function (n) { io.observe(n); });
  }

  /* ---------------- today's date for the daily challenge ---------------- */
  var dd = $('#daily-date');
  if (dd) try { dd.textContent = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }); } catch (e) { /* keep default text */ }
})();
