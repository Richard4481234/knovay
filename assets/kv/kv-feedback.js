/* Knovay feedback: the "Report an issue" button and the homepage study survey.
   Writes to the same Firestore collections as before (project geoproof-a2db0: `feedback` and `survey`)
   with the same fields. The Firebase SDK is loaded only when someone actually sends something.
   The Firebase web config below is a public project identifier, not a secret; access is controlled by
   Firestore security rules on the project.

   Reliability (Milestone 1.5): inputs are validated and length-limited before sending; nothing is sent
   while the browser is offline; a send that takes too long is reported honestly ("not confirmed yet")
   instead of spinning forever, and the original attempt keeps running so a retry does not create a
   duplicate; the button cannot be pressed twice. On a staging copy (<html data-kv-env="staging">) nothing
   is sent to Firebase: submissions are kept in this browser and clearly marked as test data. */
(function () {
  'use strict';
  var doc = document;
  var SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  var GEO = { apiKey: 'AIzaSyB2YooHATeNcu_3lYzL7vOjTwpDDlP6I1U', authDomain: 'geoproof-a2db0.firebaseapp.com',
    projectId: 'geoproof-a2db0', storageBucket: 'geoproof-a2db0.firebasestorage.app',
    messagingSenderId: '504119803431', appId: '1:504119803431:web:87f82a578f16367801d802' };
  var LIMIT = { message: 5000, email: 254, site: 40, page: 2000, ua: 512 };
  var T = window.__KV_FEEDBACK_TIMEOUTS || {};   // tests shorten these
  var SOFT_MS = T.soft || 12000, HARD_MS = T.hard || 45000;   // "still sending…" after 12 s; stop waiting after 45 s
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var ENV = (doc.documentElement.getAttribute('data-kv-env') || 'production');

  /* ---------------- validation (pure; tested in tests/unit/feedback.test.mjs) ---------------- */
  function clip(s, n) { s = String(s == null ? '' : s).replace(/\u0000/g, ''); return s.length > n ? s.slice(0, n) : s; }
  function validateFeedback(p) {
    p = p || {}; var errors = [];
    var message = String(p.message == null ? '' : p.message).trim(), email = String(p.email == null ? '' : p.email).trim();
    if (!message) errors.push({ field: 'message', text: 'Describe the issue before sending.' });
    if (message.length > LIMIT.message) errors.push({ field: 'message', text: 'Keep it under ' + LIMIT.message + ' characters.' });
    if (email && (!EMAIL.test(email) || email.length > LIMIT.email)) errors.push({ field: 'email', text: 'Enter a valid email address, or leave it blank.' });
    return { ok: !errors.length, errors: errors, doc: { message: clip(message, LIMIT.message), email: clip(email, LIMIT.email),
      site: clip(p.site || 'Knovay', LIMIT.site), page: clip(p.page, LIMIT.page), ua: clip(p.ua, LIMIT.ua) } };
  }
  function validateSurvey(p) {
    p = p || {}; var errors = [];
    var rating = Number(p.rating), message = String(p.message == null ? '' : p.message).trim(), email = String(p.email == null ? '' : p.email).trim();
    if (!(rating >= 1 && rating <= 5 && Math.floor(rating) === rating)) errors.push({ field: 'rating', text: 'Choose a rating from 1 to 5 first.' });
    if (message.length > LIMIT.message) errors.push({ field: 'message', text: 'Keep it under ' + LIMIT.message + ' characters.' });
    if (email && (!EMAIL.test(email) || email.length > LIMIT.email)) errors.push({ field: 'email', text: 'Enter a valid email address, or leave it blank.' });
    return { ok: !errors.length, errors: errors, doc: { rating: rating >= 1 && rating <= 5 ? Math.floor(rating) : 0, message: clip(message, LIMIT.message), email: clip(email, LIMIT.email), ua: clip(p.ua, LIMIT.ua) } };
  }
  // Wording for the person, by failure kind. Errors say what happened and what to do.
  function explain(err) {
    var code = err && (err.code || err.kvCode) || '';
    if (code === 'offline') return 'You appear to be offline, so nothing was sent. Reconnect and send again.';
    if (code === 'not-confirmed') return 'We could not confirm it was received. Check your connection; if you send again, it may arrive twice.';
    if (code === 'sdk-load') return 'The sending service could not load (a blocker or a network filter may be stopping it). Nothing was sent.';
    if (code === 'permission-denied' || code === 'firestore/permission-denied') return 'The server refused this submission. Nothing was saved.';
    if (code === 'invalid') return (err.errors && err.errors[0] && err.errors[0].text) || 'Check the form and try again.';
    return 'It was not sent. Check your connection and try again.';
  }

  /* ---------------- transport ---------------- */
  var dbPromise = null;
  function firestore() {
    if (!dbPromise) {
      dbPromise = Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-firestore.js')]).then(function (m) {
        var appMod = m[0], fs = m[1], app;
        try { app = appMod.getApp('geo'); } catch (e) { app = appMod.initializeApp(GEO, 'geo'); }
        return { fs: fs, db: fs.getFirestore(app) };
      }, function (e) { var x = new Error('sdk-load'); x.kvCode = 'sdk-load'; x.cause = e; throw x; });
      dbPromise.catch(function () { dbPromise = null; });
    }
    return dbPromise;
  }
  function stagingSink(collection, data) {
    var rec = { collection: collection, data: data, isTest: true, at: new Date().toISOString() };
    try { var a = JSON.parse(sessionStorage.getItem('kv:test-submissions') || '[]'); a.push(rec); sessionStorage.setItem('kv:test-submissions', JSON.stringify(a)); } catch (e) { /* ignore */ }
    if (window.console) console.info('[knovay staging] test submission kept in this browser, not sent:', rec);
    return new Promise(function (r) { setTimeout(function () { r({ staging: true }); }, 250); });
  }
  // Resolves when the server confirms; calls onSlow once if that takes longer than SOFT_MS.
  function send(collection, data, onSlow) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { var off = new Error('offline'); off.kvCode = 'offline'; return Promise.reject(off); }
    if (ENV === 'staging') return stagingSink(collection, data);
    var write = firestore().then(function (x) { data.createdAt = x.fs.serverTimestamp(); return x.fs.addDoc(x.fs.collection(x.db, collection), data); });
    return new Promise(function (resolve, reject) {
      var done = false;
      var soft = setTimeout(function () { if (!done && onSlow) onSlow(); }, SOFT_MS);
      var hard = setTimeout(function () { if (done) return; done = true; var t = new Error('not-confirmed'); t.kvCode = 'not-confirmed'; reject(t); }, HARD_MS);
      write.then(function (v) { clearTimeout(soft); clearTimeout(hard); if (!done) { done = true; resolve(v); } else lateSuccess(collection); },
        function (e) { clearTimeout(soft); clearTimeout(hard); if (!done) { done = true; reject(e); } });
    });
  }
  // A write that lands after we stopped waiting: tell any open form so it can show success after all.
  function lateSuccess(collection) { try { doc.dispatchEvent(new CustomEvent('kv:late-success', { detail: { collection: collection } })); } catch (e) { /* ignore */ } }

  function submitFeedback(p, onSlow) { var v = validateFeedback(p); if (!v.ok) { var e = new Error('invalid'); e.kvCode = 'invalid'; e.errors = v.errors; return Promise.reject(e); } return send('feedback', v.doc, onSlow); }
  function submitSurvey(p, onSlow) { var v = validateSurvey(p); if (!v.ok) { var e = new Error('invalid'); e.kvCode = 'invalid'; e.errors = v.errors; return Promise.reject(e); } return send('survey', v.doc, onSlow); }
  if (typeof window.knovayFeedback !== 'function') window.knovayFeedback = submitFeedback;
  if (typeof window.knovaySurvey !== 'function') window.knovaySurvey = submitSurvey;
  window.__kvFeedback = { validateFeedback: validateFeedback, validateSurvey: validateSurvey, explain: explain, LIMIT: LIMIT, SOFT_MS: SOFT_MS, HARD_MS: HARD_MS, ENV: ENV };

  /* ---------------- homepage survey form ---------------- */
  (function () {
    var form = doc.getElementById('kvs-form'); if (!form) return;
    var rateWrap = doc.getElementById('kvs-rate'), note = doc.getElementById('kvs-note'), submit = doc.getElementById('kvs-submit'), thanks = doc.getElementById('kvs-thanks');
    var msgEl = doc.getElementById('kvs-msg'), emailEl = doc.getElementById('kvs-email');
    var buttons = Array.prototype.slice.call(rateWrap.querySelectorAll('button[data-v]')), rating = 0, sending = false;
    msgEl.setAttribute('maxlength', String(LIMIT.message)); emailEl.setAttribute('maxlength', String(LIMIT.email));
    function pick(b, focus) {
      rating = parseInt(b.getAttribute('data-v'), 10);
      buttons.forEach(function (x) { var on = x === b; x.setAttribute('aria-checked', on ? 'true' : 'false'); x.tabIndex = on ? 0 : -1; });
      show('', ''); if (focus) b.focus();
    }
    buttons.forEach(function (b, i) {
      b.tabIndex = i === 0 ? 0 : -1;
      b.addEventListener('click', function () { pick(b); });
      b.addEventListener('keydown', function (e) {
        var j = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1 }[e.key];
        if (j === undefined) return; e.preventDefault(); pick(buttons[(j + buttons.length) % buttons.length], true);
      });
    });
    function show(kind, text) { note.className = 'kv-form-msg' + (kind ? ' ' + kind : ''); note.textContent = text; }
    function markInvalid(field) {
      [msgEl, emailEl].forEach(function (el) { el.removeAttribute('aria-invalid'); });
      var el = field === 'email' ? emailEl : field === 'message' ? msgEl : null;
      if (el) { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', 'kvs-note'); el.focus(); } else if (field === 'rating') buttons[0].focus();
    }
    function succeed() { form.style.display = 'none'; thanks.style.display = 'block'; thanks.focus && thanks.setAttribute('tabindex', '-1'); thanks.focus(); }
    doc.addEventListener('kv:late-success', function (e) { if (e.detail.collection === 'survey' && form.style.display !== 'none') succeed(); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sending) return;                        // repeated clicks do nothing while a send is in flight
      var payload = { rating: rating, message: msgEl.value, email: emailEl.value, ua: navigator.userAgent };
      var v = validateSurvey(payload);
      if (!v.ok) { show('err', v.errors[0].text); markInvalid(v.errors[0].field); return; }
      markInvalid(null);
      sending = true; submit.disabled = true; submit.textContent = 'Sending…'; show('', '');
      window.knovaySurvey(payload, function () { show('', 'Still sending… this is taking longer than usual.'); })
        .then(function (r) { if (r && r.staging) thanks.querySelector('b').textContent = 'Test submission saved (staging)'; succeed(); })
        .catch(function (err) {
          show('err', explain(err));
          if (window.console) console.warn('[knovay] survey submit:', err && (err.code || err.kvCode || err.message));
        })
        .then(function () { sending = false; submit.disabled = false; submit.textContent = 'Send feedback'; });
    });
  })();

  /* ---------------- "Report an issue" (floating button + footer link) ---------------- */
  (function () {
    if (window.__knovayReport) return; window.__knovayReport = true;
    var ACCENT = '#12305A', lastFocus = null;
    function injectStyle() {
      if (doc.getElementById('kv-report-style')) return;
      var css = [
        // Icon-only until hovered or focused, so it covers as little of the page as possible; hidden on phones,
        // where the footer and the feedback section offer the same action.
        '#kv-report-btn{position:fixed;right:16px;bottom:16px;z-index:2147483000;display:inline-flex;align-items:center;gap:7px;min-width:44px;height:44px;justify-content:center;background:' + ACCENT + ';color:#fff;border:2px solid #fff;border-radius:999px;padding:0 11px;font:600 14px/1 "Source Sans 3",system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 20px -6px rgba(0,0,0,.45)}',
        '#kv-report-btn .kv-rlabel{display:none}#kv-report-btn:hover .kv-rlabel,#kv-report-btn:focus-visible .kv-rlabel{display:inline}#kv-report-btn:hover,#kv-report-btn:focus-visible{padding:0 15px}',
        '#kv-report-btn:hover{background:#1B3F72}',
        '#kv-report-btn:focus-visible{outline:3px solid #F2B632;outline-offset:2px}',
        '@media(max-width:700px){#kv-report-btn{display:none}}',
        '#kv-report-ov{position:fixed;inset:0;z-index:2147483001;display:none;align-items:center;justify-content:center;background:rgba(11,31,58,.45);padding:18px}',
        '#kv-report-ov.on{display:flex}',
        '#kv-report-card{width:100%;max-width:440px;background:var(--kv-paper,#fff);color:var(--kv-text,#1C2633);border-radius:8px;padding:22px 22px 18px;box-shadow:0 30px 80px -20px rgba(0,0,0,.55);font-family:"Source Sans 3",system-ui,sans-serif}',
        '#kv-report-card h2{margin:0 0 4px;font:700 19px/1.2 "Source Sans 3",system-ui,sans-serif;color:var(--kv-ink,#0E1B2E)}',
        '#kv-report-card .kv-sub{margin:0 0 15px;font-size:14px;color:var(--kv-text-2,#485466);line-height:1.5}',
        '#kv-report-card label{display:block;font-size:14px;font-weight:700;margin:0 0 5px}',
        '#kv-report-card textarea,#kv-report-card input{width:100%;box-sizing:border-box;border:1.5px solid var(--kv-line-strong,#B4BFCD);border-radius:4px;padding:10px 12px;font:400 15px/1.5 inherit;color:inherit;background:var(--kv-paper,#fff)}',
        '#kv-report-card [aria-invalid="true"]{border-color:var(--kv-err,#A8341A)}',
        '#kv-report-card textarea{min-height:110px;resize:vertical}',
        '#kv-report-card textarea:focus,#kv-report-card input:focus{outline:none;border-color:' + ACCENT + ';box-shadow:0 0 0 3px #F2B632}',
        '#kv-report-card .kv-row{margin:0 0 13px}',
        '#kv-report-card .kv-count{font-size:12px;color:var(--kv-text-3,#5F6B7D);text-align:right;margin-top:3px}',
        '#kv-report-actions{display:flex;justify-content:flex-end;align-items:center;gap:9px;margin-top:4px}',
        '.kv-rbtn{border-radius:4px;padding:10px 16px;min-height:44px;font:700 14px/1 inherit;cursor:pointer;border:1.5px solid transparent}',
        '.kv-rcancel{background:transparent;border-color:var(--kv-line-strong,#B4BFCD);color:inherit}',
        '.kv-rsend{background:' + ACCENT + ';color:#fff}',
        '.kv-rsend:disabled{opacity:.5;cursor:default}',
        '#kv-report-actions .kv-status{flex:1;text-align:left;font-size:13px;color:var(--kv-err,#A8341A);line-height:1.35}',
        '#kv-report-actions .kv-status.kv-wait{color:var(--kv-text-2,#485466)}'
      ].join('');
      var s = doc.createElement('style'); s.id = 'kv-report-style'; s.textContent = css; doc.head.appendChild(s);
    }
    function buildButton() {
      if (doc.getElementById('kv-report-btn')) return;
      var b = doc.createElement('button'); b.id = 'kv-report-btn'; b.type = 'button';
      b.innerHTML = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M12 8v4" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="15" r="1" fill="#fff"/></svg><span class="kv-rlabel">Report an issue</span>'; b.setAttribute('aria-label', 'Report an issue');
      b.addEventListener('click', openModal); doc.body.appendChild(b);
    }
    function close() { var ov = doc.getElementById('kv-report-ov'); if (ov) ov.classList.remove('on'); if (lastFocus && lastFocus.focus) lastFocus.focus(); }
    function openModal(e) {
      injectStyle(); lastFocus = (e && e.currentTarget) || doc.activeElement;
      var old = doc.getElementById('kv-report-ov'); if (old) old.parentNode.removeChild(old);
      var ov = doc.createElement('div'); ov.id = 'kv-report-ov';
      ov.innerHTML = '<div id="kv-report-card" role="dialog" aria-modal="true" aria-labelledby="kv-report-h"><h2 id="kv-report-h">Report an issue</h2><p class="kv-sub">Spotted a bug, a wrong answer, or something confusing? It goes straight to the Knovay team. <a href="https://knovay.com/privacy.html" target="_blank" rel="noopener">Privacy policy</a></p><div class="kv-row"><label for="kv-msg">What happened?</label><textarea id="kv-msg" maxlength="' + LIMIT.message + '" aria-describedby="kv-msg-count" placeholder="Describe the issue…"></textarea><div class="kv-count" id="kv-msg-count">0 / ' + LIMIT.message + '</div></div><div class="kv-row"><label for="kv-email">Your email (optional)</label><input id="kv-email" type="email" maxlength="' + LIMIT.email + '" autocomplete="email" placeholder="So we can reply"></div><div id="kv-report-actions"><span class="kv-status" role="status" aria-live="polite"></span><button class="kv-rbtn kv-rcancel" type="button">Cancel</button><button class="kv-rbtn kv-rsend" type="button" disabled>Send report</button></div></div>';
      doc.body.appendChild(ov);
      var msg = ov.querySelector('#kv-msg'), email = ov.querySelector('#kv-email'), sendBtn = ov.querySelector('.kv-rsend'), status = ov.querySelector('.kv-status'), count = ov.querySelector('#kv-msg-count'), sending = false;
      function sent(r) {
        var card = ov.querySelector('#kv-report-card');
        card.innerHTML = '<h2 id="kv-report-h">' + (r && r.staging ? 'Test report saved (staging)' : 'Report sent') + '</h2><p class="kv-sub">' + (r && r.staging ? 'This staging copy keeps reports in your browser as test data; nothing was sent.' : 'Thanks. It went straight to the Knovay team.') + '</p><div id="kv-report-actions"><button class="kv-rbtn kv-rsend" type="button">Close</button></div>';
        var c = card.querySelector('button'); c.addEventListener('click', close); c.focus();
      }
      msg.addEventListener('input', function () { sendBtn.disabled = sending || !msg.value.trim(); count.textContent = msg.value.length + ' / ' + LIMIT.message; });
      ov.querySelector('.kv-rcancel').addEventListener('click', close);
      ov.addEventListener('click', function (ev) { if (ev.target === ov) close(); });
      ov.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape') { close(); return; }
        if (ev.key === 'Tab') { // keep focus inside the dialog
          var f = Array.prototype.filter.call(ov.querySelectorAll('a,button,textarea,input'), function (x) { return !x.disabled; }), first = f[0], last = f[f.length - 1];
          if (ev.shiftKey && doc.activeElement === first) { ev.preventDefault(); last.focus(); } else if (!ev.shiftKey && doc.activeElement === last) { ev.preventDefault(); first.focus(); }
        }
      });
      doc.addEventListener('kv:late-success', function (e) { if (e.detail.collection === 'feedback' && ov.parentNode) sent(); }, { once: true });
      sendBtn.addEventListener('click', function () {
        if (sending) return;
        var payload = { message: msg.value, email: email.value, site: 'Knovay', page: location.pathname === '/study/' ? location.origin + location.pathname : location.href, ua: navigator.userAgent };
        var v = validateFeedback(payload);
        email.removeAttribute('aria-invalid'); msg.removeAttribute('aria-invalid');
        if (!v.ok) { status.className = 'kv-status'; status.textContent = v.errors[0].text; var bad = v.errors[0].field === 'email' ? email : msg; bad.setAttribute('aria-invalid', 'true'); bad.focus(); return; }
        sending = true; status.className = 'kv-status'; status.textContent = ''; sendBtn.disabled = true; sendBtn.textContent = 'Sending…';
        window.knovayFeedback(payload, function () { status.className = 'kv-status kv-wait'; status.textContent = 'Still sending… this is taking longer than usual.'; })
          .then(sent, function (err) { status.className = 'kv-status'; status.textContent = explain(err); sendBtn.textContent = 'Send report'; })
          .then(function () { sending = false; if (sendBtn.isConnected) sendBtn.disabled = !msg.value.trim(); });
      });
      ov.classList.add('on'); setTimeout(function () { msg.focus(); }, 30);
    }
    function ready(fn) { if (doc.body) fn(); else doc.addEventListener('DOMContentLoaded', fn); }
    ready(function () {
      injectStyle(); buildButton();
      Array.prototype.forEach.call(doc.querySelectorAll('[data-kv-report]'), function (b) { b.addEventListener('click', openModal); });
    });
  })();
})();
