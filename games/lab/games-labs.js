/* Math Games (knovay.com/games/) — Knovay lab switcher pill + "Report an issue" button.
   Same pattern as the other Knovay labs (adapted from UIL Practice's uil-labs.js): a small floating
   "Labs" pill (bottom-right) linking Knovay home and every lab, and the floating report button whose
   message goes straight to Firestore through window.knovayFeedback (set up in games-firebase.js).
   Both stay hidden while a Number dash run is going (body.kg-busy) so nothing covers the game. */
(function(){
  "use strict";
  if (window.__gamesLabs) return; window.__gamesLabs = true;

  var LINKS = [
    { href:"https://knovay.com/",          name:"Knovay home", ic:"<svg viewBox='0 0 64 64' width='24' height='24' aria-hidden='true' style='display:block'><rect width='64' height='64' rx='14' fill='#12305A'/><ellipse cx='32' cy='32' rx='23' ry='9' transform='rotate(-25 32 32)' fill='none' stroke='#fff' stroke-width='2.6'/><polygon points='32,19 34.55,29.45 45,32 34.55,34.55 32,45 29.45,34.55 19,32 29.45,29.45' fill='#F2B632' stroke='#12305A' stroke-width='2' stroke-linejoin='round'/><circle cx='51.95' cy='27.66' r='3.8' fill='#fff' stroke='#12305A' stroke-width='1.6'/></svg>", col:"#12305a", tint:"transparent" },
    { href:"https://geoproof.knovay.com/", name:"GeoProof",    ic:"<svg viewBox='0 0 64 64' width='24' height='24' aria-hidden='true' style='display:block'><rect width='64' height='64' rx='14' fill='#1F6FB2'/><path d='M16 48 L48 48 L16 16 Z' fill='none' stroke='#fff' stroke-width='5' stroke-linejoin='round'/><rect x='16' y='39' width='9' height='9' fill='#F2B632'/><path d='M16 48 L48 48 L16 16 Z' fill='none' stroke='#fff' stroke-width='5' stroke-linejoin='round'/></svg>", col:"#1f74b5", tint:"transparent" },
    { href:"https://physica.knovay.com/",  name:"Physica",     ic:"<svg viewBox='0 0 64 64' width='24' height='24' aria-hidden='true' style='display:block'><rect width='64' height='64' rx='14' fill='#6C46D6'/><path d='M14 13 H50' stroke='#fff' stroke-width='4.5' stroke-linecap='round'/><path d='M32 13 L43 42' stroke='#fff' stroke-width='3.2' stroke-linecap='round'/><path d='M19 40 A30 30 0 0 0 45 40' fill='none' stroke='#fff' stroke-width='2.2' stroke-dasharray='3 4' stroke-linecap='round' opacity='.8'/><circle cx='43' cy='43' r='7.5' fill='#F2B632' stroke='#6C46D6' stroke-width='2'/></svg>", col:"#6c46d6", tint:"transparent" },
    { href:"https://calculo.knovay.com/",  name:"Calculo",     ic:"<svg viewBox='0 0 64 64' width='24' height='24' aria-hidden='true' style='display:block'><rect width='64' height='64' rx='14' fill='#0E8A67'/><path d='M10 47 C22 47 26 19 54 17' fill='none' stroke='#fff' stroke-width='5' stroke-linecap='round'/><path d='M13.3 46.8 L38.7 16.1' stroke='#F2B632' stroke-width='3.4' stroke-linecap='round'/><circle cx='26' cy='31.75' r='5.4' fill='#F2B632' stroke='#0E8A67' stroke-width='2'/></svg>", col:"#0e9c74", tint:"transparent" },
    { href:"https://knovay.com/linear-algebra/", name:"Linearia", ic:"<svg viewBox='0 0 64 64' width='24' height='24' aria-hidden='true' style='display:block'><rect width='64' height='64' rx='14' fill='#5A7A0A'/><path d='M14 48 L36 40 L50 14 L28 22 Z' fill='#fff' fill-opacity='.22' stroke='#fff' stroke-width='2.2' stroke-linejoin='round'/><path d='M14 48 L36 40' stroke='#F2B632' stroke-width='5' stroke-linecap='round'/><path d='M14 48 L28 22' stroke='#fff' stroke-width='5' stroke-linecap='round'/></svg>", col:"#5a7a0a", tint:"transparent" },
    { href:"https://uil.knovay.com/",      name:"UIL Practice", ic:"<svg viewBox='0 0 64 64' width='24' height='24' aria-hidden='true' style='display:block'><g transform='scale(2)'><rect width='32' height='32' rx='7' fill='#f7c600'/><path d='M8.5 23.5 L20.5 11.5 L23.5 14.5 L11.5 26.5 L7.5 27.5 Z' fill='#141518'/><path d='M21.8 10.2 L23.3 8.7 L26.3 11.7 L24.8 13.2 Z' fill='#d1121f'/></g></svg>", col:"#a63d3d", tint:"transparent" },
    { href:"https://knovay.com/games/",    name:"Math Games",  ic:"<svg viewBox='0 0 64 64' width='24' height='24' aria-hidden='true' style='display:block'><rect width='64' height='64' rx='14' fill='#A63D3D'/><rect x='14' y='14' width='16' height='16' rx='3.5' fill='#fff'/><rect x='34' y='14' width='16' height='16' rx='3.5' fill='#F2B632'/><rect x='14' y='34' width='16' height='16' rx='3.5' fill='#fff'/><rect x='34' y='34' width='16' height='16' rx='3.5' fill='#fff'/></svg>", col:"#a63d3d", tint:"transparent" },
    { href:"https://knovay.com/explore/", name:"Search all labs", ic:"<svg viewBox='0 0 64 64' width='24' height='24' aria-hidden='true' style='display:block'><rect width='64' height='64' rx='14' fill='#12305A'/><circle cx='28' cy='28' r='12' fill='none' stroke='#fff' stroke-width='5'/><path d='M37 37 L48 48' stroke='#F2B632' stroke-width='6' stroke-linecap='round'/></svg>", col:"#12305a", tint:"transparent" }
  ];
  var CURRENT = "Math Games", SITE = "Math Games", ACCENT = "#2a2d33";

  function ready(fn){ if (document.body) fn(); else document.addEventListener("DOMContentLoaded", fn); }

  function css(){
    if (document.getElementById("uxsw-style")) return;
    var s = document.createElement("style"); s.id = "uxsw-style";
    s.textContent =
      "#uxsw{position:fixed;right:18px;bottom:18px;z-index:2147483000;font-family:'Public Sans',system-ui,sans-serif}"
    + "#uxsw *{box-sizing:border-box}"
    + "#uxsw .uxsw-btn{display:inline-flex;align-items:center;gap:8px;background:rgba(255,255,255,.92);color:#1b2430;"
      + "border:1px solid rgba(40,58,84,.28);border-radius:999px;padding:9px 14px;font:600 13px 'Public Sans',system-ui,sans-serif;"
      + "cursor:pointer;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 8px 26px -10px rgba(0,0,0,.6)}"
    + "#uxsw .uxsw-btn:hover{border-color:#a63d3d}"
    + "#uxsw .uxsw-btn svg{display:block}"
    + "#uxsw .uxsw-chev{font-size:10px;color:#59626f;transition:transform .15s}"
    + "#uxsw.open .uxsw-chev{transform:rotate(180deg)}"
    + "#uxsw .uxsw-menu{position:absolute;right:0;bottom:calc(100% + 10px);min-width:200px;background:#fff;"
      + "border:1px solid rgba(40,58,84,.2);border-radius:13px;box-shadow:0 20px 50px -14px rgba(0,0,0,.7);padding:6px;display:none}"
    + "#uxsw.open .uxsw-menu{display:block}"
    + "#uxsw .uxsw-lab{font-size:12px;font-weight:600;color:#6b7280;padding:7px 10px 4px}"
    + "#uxsw .uxsw-menu a{display:flex;align-items:center;gap:10px;padding:9px 11px;border-radius:9px;text-decoration:none;color:#1b2430;font-size:14px;font-weight:500}"
    + "#uxsw .uxsw-menu a:hover{background:rgba(40,58,84,.12)}"
    + "#uxsw .uxsw-ic{width:24px;height:24px;border-radius:7px;display:grid;place-items:center;font-size:13px;flex:none;line-height:1}"
    + "#uxsw .uxsw-cur{font-weight:700}"
    + "#uxsw .uxsw-tick{margin-left:auto;color:#a63d3d;font-size:13px}"
    + "#uxsw .uxsw-div{height:1px;background:rgba(40,58,84,.14);margin:5px 6px}"
    + "#uxsw .uxsw-menu a:focus-visible,#uxsw .uxsw-btn:focus-visible,#kv-report-btn:focus-visible{outline:3px solid #f4c430;outline-offset:2px}"
    + "@media(max-width:520px){#uxsw .uxsw-txt{display:none}}"
    /* report button, stacked above the Labs pill */
    + "#kv-report-btn{position:fixed;right:18px;bottom:66px;z-index:2147482900;display:inline-flex;align-items:center;gap:7px;background:#f4c430;color:#141518;"
      + "border:1px solid #141518;border-radius:999px;padding:10px 15px;font:600 13px/1 'Public Sans',system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 20px -6px rgba(0,0,0,.45)}"
    + "#kv-report-btn:hover{filter:brightness(1.06)}"
    + "#kv-report-btn svg{display:block}"
    + "@media(max-width:560px){#kv-report-btn .kv-rlabel{display:none}#kv-report-btn{padding:11px}}"
    + "#kv-report-ov{position:fixed;inset:0;z-index:2147483001;display:none;align-items:center;justify-content:center;background:rgba(20,21,24,.45);padding:18px}"
    + "#kv-report-ov.on{display:flex}"
    + "#kv-report-card{width:100%;max-width:440px;background:#fff;color:#1a1a1a;border-radius:16px;padding:22px 22px 18px;box-shadow:0 30px 80px -20px rgba(0,0,0,.55);"
      + "box-sizing:border-box;font-family:'Public Sans',system-ui,sans-serif}"
    + "#kv-report-card h3{margin:0 0 4px;font-size:18px;font-weight:700}"
    + "#kv-report-card .kv-sub{margin:0 0 15px;font-size:13.5px;color:#5d6068;line-height:1.5}"
    + "#kv-report-card .kv-where{margin:-6px 0 14px;font-size:13px;color:#141518;background:#fff3c4;border:1px solid #e9d98a;border-radius:8px;padding:7px 10px}"
    + "#kv-report-card label{display:block;font-size:13px;font-weight:600;color:#374151;margin:0 0 5px}"
    + "#kv-report-card textarea,#kv-report-card input{width:100%;box-sizing:border-box;border:1px solid #c9ccd3;border-radius:10px;padding:10px 12px;font:400 15px/1.5 inherit;color:#1a1a1a;background:#fff}"
    + "#kv-report-card textarea{min-height:110px;resize:vertical}"
    + "#kv-report-card textarea:focus,#kv-report-card input:focus{outline:none;border-color:#141518;box-shadow:0 0 0 3px rgba(244,196,48,.45)}"
    + "#kv-report-card .kv-row{margin:0 0 13px}"
    + "#kv-report-actions{display:flex;justify-content:flex-end;gap:9px;margin-top:4px}"
    + ".kv-btn{border-radius:999px;padding:10px 16px;font:600 14px/1 inherit;cursor:pointer;border:1px solid transparent}"
    + ".kv-cancel{background:#fff;border-color:#c9ccd3;color:#4b5563}"
    + ".kv-cancel:hover{border-color:#9aa0aa;color:#1a1a1a}"
    + ".kv-send{background:" + ACCENT + ";color:#fff}"
    + ".kv-send:disabled{opacity:.45;cursor:default}"
    + "#kv-report-actions .kv-status{flex:1;text-align:left;font-size:12.5px;color:#c0392b;line-height:1.35}"
    + ".kv-ok{width:46px;height:46px;border-radius:50%;background:#e7f7ee;color:#1e7a3c;display:grid;place-items:center;font-size:24px;font-weight:800;margin:2px 0 12px}"
    /* nothing floats over a Number dash run */
    + "body.kg-busy #uxsw,body.kg-busy #kv-report-btn{display:none!important}";
    document.head.appendChild(s);
  }

  function buildSwitcher(){
    if (document.getElementById("uxsw")) return;
    var wrap = document.createElement("div"); wrap.id = "uxsw";
    var rows = LINKS.map(function(l){
      var cur = l.name === CURRENT;
      return '<a role="menuitem" href="' + l.href + '"' + (cur ? ' class="uxsw-cur" aria-current="page"' : '') + '>'
        + '<span class="uxsw-ic" style="background:' + l.tint + ';color:' + l.col + '">' + l.ic + '</span>'
        + l.name + (cur ? '<span class="uxsw-tick">✓</span>' : '') + '</a>';
    }).join("");
    wrap.innerHTML =
      '<button type="button" class="uxsw-btn" aria-haspopup="true" aria-expanded="false" aria-label="Switch Knovay labs">'
      + '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="6" stroke="currentColor" stroke-width="1.6"/>'
      + '<path d="M7 16 L15.5 7.5 L17.5 9.5 L9 18 L6.5 18.5 Z" fill="#f4c430" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>'
      + '<span class="uxsw-txt">Labs</span><span class="uxsw-chev">▴</span></button>'
      + '<div class="uxsw-menu" role="menu"><div class="uxsw-lab">Knovay labs</div>' + rows
      + '<div class="uxsw-div"></div><a role="menuitem" href="https://knovay.com/settings/"><span class="uxsw-ic" style="background:rgba(40,58,84,.1);color:#1b2430"><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false" style="display:block"><path fill="currentColor" fill-rule="evenodd" stroke="currentColor" stroke-width="1" stroke-linejoin="round" d="M10.23 4.61 L10.43 1.52 L13.57 1.52 L13.77 4.61 L15.97 5.52 L18.31 3.48 L20.52 5.69 L18.48 8.03 L19.39 10.23 L22.48 10.43 L22.48 13.57 L19.39 13.77 L18.48 15.97 L20.52 18.31 L18.31 20.52 L15.97 18.48 L13.77 19.39 L13.57 22.48 L10.43 22.48 L10.23 19.39 L8.03 18.48 L5.69 20.52 L3.48 18.31 L5.52 15.97 L4.61 13.77 L1.52 13.57 L1.52 10.43 L4.61 10.23 L5.52 8.03 L3.48 5.69 L5.69 3.48 L8.03 5.52 Z M15.7 12 A3.7 3.7 0 1 0 8.3 12 A3.7 3.7 0 1 0 15.7 12 Z"/></svg></span>Settings</a></div>';
    document.body.appendChild(wrap);
    var btn = wrap.querySelector(".uxsw-btn");
    function setOpen(on){ wrap.classList.toggle("open", on); btn.setAttribute("aria-expanded", on ? "true" : "false"); }
    btn.addEventListener("click", function(e){ e.stopPropagation(); setOpen(!wrap.classList.contains("open")); });
    document.addEventListener("click", function(e){ if (!wrap.contains(e.target)) setOpen(false); });
    document.addEventListener("keydown", function(e){ if (e.key === "Escape" && wrap.classList.contains("open")){ setOpen(false); btn.focus(); } });
  }

  /* ---- Report an issue (same flow as knovay.com; adds which problem was on screen) ---- */
  function where(){
    /* Which game is on screen: page titles look like "Gomoku | Knovay Math Games". */
    var parts = (document.title || "").split(" | ");
    return parts.length > 1 ? parts.slice(0, -1).join(", ") : "";
  }
  function buildButton(){
    if (document.getElementById("kv-report-btn")) return;
    var b = document.createElement("button"); b.id = "kv-report-btn"; b.type = "button"; b.setAttribute("aria-label", "Report an issue");
    b.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 8v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="15" r="1" fill="currentColor"/></svg><span class="kv-rlabel">Report an issue</span>';
    b.addEventListener("click", openModal); document.body.appendChild(b);
  }
  var lastFocus = null;
  function openModal(){
    lastFocus = document.activeElement;
    var old = document.getElementById("kv-report-ov"); if (old && old.parentNode) old.parentNode.removeChild(old);
    var w = where();
    var ov = document.createElement("div"); ov.id = "kv-report-ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-labelledby", "kv-h");
    ov.innerHTML = '<div id="kv-report-card"><h3 id="kv-h">Report an issue</h3><p class="kv-sub">Spotted a wrong answer, a puzzle that won\u2019t work, or a bug? Tell us. It goes straight to the Knovay team. <a href="https://knovay.com/privacy.html" target="_blank" rel="noopener">Privacy</a></p>'
      + (w ? '<p class="kv-where">About: ' + w.replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c]; }) + '</p>' : '')
      + '<div class="kv-row"><label for="kv-msg">Your comment</label><textarea id="kv-msg" placeholder="Describe the issue…"></textarea></div>'
      + '<div class="kv-row"><label for="kv-email">Your email (optional)</label><input id="kv-email" type="email" placeholder="so we can reply"></div>'
      + '<div id="kv-report-actions"><span class="kv-status" aria-live="polite"></span><button class="kv-btn kv-cancel" type="button">Cancel</button><button class="kv-btn kv-send" type="button" disabled>Send report</button></div></div>';
    document.body.appendChild(ov); ov.classList.add("on");
    var msg = ov.querySelector("#kv-msg"), email = ov.querySelector("#kv-email"), send = ov.querySelector(".kv-send");
    msg.addEventListener("input", function(){ send.disabled = msg.value.trim().length === 0; });
    ov.querySelector(".kv-cancel").addEventListener("click", closeModal);
    send.addEventListener("click", function(){ submit(msg.value, email.value, w); });
    ov.addEventListener("click", function(e){ if (e.target === ov) closeModal(); });
    ov.addEventListener("keydown", function(e){ e.stopPropagation(); if (e.key === "Escape") closeModal(); });
    setTimeout(function(){ try { msg.focus(); } catch (e) {} }, 30);
  }
  function closeModal(){
    var ov = document.getElementById("kv-report-ov"); if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
    try { if (lastFocus) lastFocus.focus(); } catch (e) {}
  }
  function submit(comment, replyEmail, w){
    comment = (comment || "").trim(); if (!comment) return; replyEmail = (replyEmail || "").trim();
    var ov = document.getElementById("kv-report-ov"); if (!ov) return;
    var send = ov.querySelector(".kv-send"), status = ov.querySelector(".kv-status");
    if (navigator.onLine === false) { status.textContent = "You appear to be offline, so nothing was sent. Reconnect and send again."; return; }
    status.textContent = ""; send.disabled = true; send.textContent = "Sending…";
    var payload = { message: comment, email: replyEmail, site: SITE, page: location.href + (w ? " | " + w : ""), ua: navigator.userAgent };
    var slow = setTimeout(function(){ status.textContent = "Still sending… this is taking longer than usual. Keep this open."; }, 12000);
    function fail(){ clearTimeout(slow); send.disabled = false; send.textContent = "Send report"; status.textContent = "Couldn't send just now. Please try again."; }
    function ok(){ clearTimeout(slow); thanks(); }
    try {
      if (typeof window.knovayFeedback === "function") window.knovayFeedback(payload).then(ok, fail);
      else fail();
    } catch (e) { fail(); }
  }
  function thanks(){
    var card = document.getElementById("kv-report-card"); if (!card) return;
    card.innerHTML = '<div class="kv-ok" aria-hidden="true">&#10003;</div><h3 id="kv-h">Thanks for the report!</h3><p class="kv-sub">It went straight to the Knovay team. We appreciate you taking the time.</p><div id="kv-report-actions"><button class="kv-btn kv-send kv-done" type="button">Close</button></div>';
    var d = card.querySelector(".kv-done"); d.addEventListener("click", closeModal); d.focus();
  }

  ready(function(){ css(); buildButton(); buildSwitcher(); });
})();
