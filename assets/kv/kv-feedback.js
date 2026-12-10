/* Knovay feedback: the "Report an issue" button and the homepage study survey.
   Both write to the same Firestore collections as before (geoproof-a2db0 / feedback and / survey) with the
   same fields. The difference: the Firebase SDK is now loaded only when someone actually sends something,
   instead of on every page view (about 100 KB of JavaScript that most visitors never use).
   The Firebase web config below is a public project identifier, not a secret; access is controlled by
   Firestore security rules on the project. */
(function () {
  'use strict';
  var doc = document;
  var SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  var GEO = { apiKey: 'AIzaSyB2YooHATeNcu_3lYzL7vOjTwpDDlP6I1U', authDomain: 'geoproof-a2db0.firebaseapp.com',
    projectId: 'geoproof-a2db0', storageBucket: 'geoproof-a2db0.firebasestorage.app',
    messagingSenderId: '504119803431', appId: '1:504119803431:web:87f82a578f16367801d802' };

  var dbPromise = null;
  function firestore() {
    if (!dbPromise) {
      dbPromise = Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-firestore.js')]).then(function (m) {
        var appMod = m[0], fs = m[1], app;
        try { app = appMod.getApp('geo'); } catch (e) { app = appMod.initializeApp(GEO, 'geo'); }
        return { fs: fs, db: fs.getFirestore(app) };
      });
      dbPromise.catch(function () { dbPromise = null; });
    }
    return dbPromise;
  }
  // Payload shapes are unchanged from the previous inline module (see tests/unit/feedback.test.mjs).
  function feedbackDoc(p) { p = p || {}; return { message: String(p.message || ''), email: String(p.email || ''), site: String(p.site || 'Knovay'), page: String(p.page || ''), ua: String(p.ua || '') }; }
  function surveyDoc(p) { p = p || {}; return { rating: Number(p.rating) || 0, message: String(p.message || ''), email: String(p.email || ''), ua: String(p.ua || '') }; }
  function send(collection, data) {
    return firestore().then(function (x) { data.createdAt = x.fs.serverTimestamp(); return x.fs.addDoc(x.fs.collection(x.db, collection), data); });
  }
  if (typeof window.knovayFeedback !== 'function') window.knovayFeedback = function (p) { return send('feedback', feedbackDoc(p)); };
  if (typeof window.knovaySurvey !== 'function') window.knovaySurvey = function (p) { return send('survey', surveyDoc(p)); };
  window.__kvFeedbackDocs = { feedbackDoc: feedbackDoc, surveyDoc: surveyDoc };

  /* ---------------- homepage survey form ---------------- */
  (function () {
    var form = doc.getElementById('kvs-form'); if (!form) return;
    var rateWrap = doc.getElementById('kvs-rate'), note = doc.getElementById('kvs-note'), submit = doc.getElementById('kvs-submit'), thanks = doc.getElementById('kvs-thanks');
    var buttons = Array.prototype.slice.call(rateWrap.querySelectorAll('button[data-v]')), rating = 0;
    function pick(b, focus) {
      rating = parseInt(b.getAttribute('data-v'), 10);
      buttons.forEach(function (x) { var on = x === b; x.setAttribute('aria-checked', on ? 'true' : 'false'); x.tabIndex = on ? 0 : -1; });
      note.className = 'kv-form-msg'; note.textContent = '';
      if (focus) b.focus();
    }
    buttons.forEach(function (b, i) {
      b.tabIndex = i === 0 ? 0 : -1;
      b.addEventListener('click', function () { pick(b); });
      b.addEventListener('keydown', function (e) {
        var j = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1 }[e.key];
        if (j === undefined) return; e.preventDefault(); pick(buttons[(j + buttons.length) % buttons.length], true);
      });
    });
    function show(kind, text) { note.className = 'kv-form-msg ' + kind; note.textContent = text; }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!rating) { show('err', 'Choose a rating from 1 to 5 first.'); buttons[0].focus(); return; }
      submit.disabled = true; submit.textContent = 'Sending…';
      window.knovaySurvey({ rating: rating, message: doc.getElementById('kvs-msg').value.trim(), email: doc.getElementById('kvs-email').value.trim(), ua: navigator.userAgent })
        .then(function () { form.style.display = 'none'; thanks.style.display = 'block'; })
        .catch(function (err) {
          submit.disabled = false; submit.textContent = 'Send feedback';
          show('err', 'Your feedback was not sent. Check your connection and try again.');
          if (window.console) console.warn('[knovay] survey submit:', err && (err.code || err.message));
        });
    });
  })();

  /* ---------------- "Report an issue" (floating button + footer link) ---------------- */
  (function () {
    if (window.__knovayReport) return; window.__knovayReport = true;
    var ACCENT = '#12305A', lastFocus = null;
    function injectStyle() {
      if (doc.getElementById('kv-report-style')) return;
      var css = [
        // Icon-only until hovered or focused, so it covers as little of the page as possible.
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
        '#kv-report-card textarea{min-height:110px;resize:vertical}',
        '#kv-report-card textarea:focus,#kv-report-card input:focus{outline:none;border-color:' + ACCENT + ';box-shadow:0 0 0 3px #F2B632}',
        '#kv-report-card .kv-row{margin:0 0 13px}',
        '#kv-report-actions{display:flex;justify-content:flex-end;align-items:center;gap:9px;margin-top:4px}',
        '.kv-rbtn{border-radius:4px;padding:10px 16px;font:700 14px/1 inherit;cursor:pointer;border:1.5px solid transparent}',
        '.kv-rcancel{background:transparent;border-color:var(--kv-line-strong,#B4BFCD);color:inherit}',
        '.kv-rsend{background:' + ACCENT + ';color:#fff}',
        '.kv-rsend:disabled{opacity:.5;cursor:default}',
        '#kv-report-actions .kv-status{flex:1;text-align:left;font-size:13px;color:var(--kv-err,#A8341A);line-height:1.35}'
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
      ov.innerHTML = '<div id="kv-report-card" role="dialog" aria-modal="true" aria-labelledby="kv-report-h"><h2 id="kv-report-h">Report an issue</h2><p class="kv-sub">Spotted a bug, a wrong answer, or something confusing? It goes straight to the Knovay team. <a href="https://knovay.com/privacy.html" target="_blank" rel="noopener">Privacy policy</a></p><div class="kv-row"><label for="kv-msg">What happened?</label><textarea id="kv-msg" placeholder="Describe the issue…"></textarea></div><div class="kv-row"><label for="kv-email">Your email (optional)</label><input id="kv-email" type="email" autocomplete="email" placeholder="So we can reply"></div><div id="kv-report-actions"><span class="kv-status" aria-live="polite"></span><button class="kv-rbtn kv-rcancel" type="button">Cancel</button><button class="kv-rbtn kv-rsend" type="button" disabled>Send report</button></div></div>';
      doc.body.appendChild(ov);
      var msg = ov.querySelector('#kv-msg'), email = ov.querySelector('#kv-email'), sendBtn = ov.querySelector('.kv-rsend'), status = ov.querySelector('.kv-status');
      msg.addEventListener('input', function () { sendBtn.disabled = !msg.value.trim(); });
      ov.querySelector('.kv-rcancel').addEventListener('click', close);
      ov.addEventListener('click', function (ev) { if (ev.target === ov) close(); });
      ov.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape') { close(); return; }
        if (ev.key === 'Tab') { // keep focus inside the dialog
          var f = Array.prototype.filter.call(ov.querySelectorAll('a,button,textarea,input'), function (x) { return !x.disabled; }), first = f[0], last = f[f.length - 1];
          if (ev.shiftKey && doc.activeElement === first) { ev.preventDefault(); last.focus(); } else if (!ev.shiftKey && doc.activeElement === last) { ev.preventDefault(); first.focus(); }
        }
      });
      sendBtn.addEventListener('click', function () {
        var text = msg.value.trim(); if (!text) return;
        status.textContent = ''; sendBtn.disabled = true; sendBtn.textContent = 'Sending…';
        window.knovayFeedback({ message: text, email: email.value.trim(), site: 'Knovay', page: location.href, ua: navigator.userAgent }).then(function () {
          var card = ov.querySelector('#kv-report-card');
          card.innerHTML = '<h2 id="kv-report-h">Report sent</h2><p class="kv-sub">Thanks. It went straight to the Knovay team.</p><div id="kv-report-actions"><button class="kv-rbtn kv-rsend" type="button">Close</button></div>';
          var c = card.querySelector('button'); c.addEventListener('click', close); c.focus();
        }, function () { sendBtn.disabled = false; sendBtn.textContent = 'Send report'; status.textContent = 'Your report was not sent. Check your connection and try again.'; });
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
