/* knovay.com/settings/ — look, my data and practice options (the account part is account.js).
   - Look: the kv_look cookie on knovay.com ("<device|light|dark>-<100|112|125>"), read by every Knovay site.
   - My data: each lab's storage belongs to its own address, so a hidden frame loads the lab's knovay-bridge.html,
     which answers only this page (info, export, erase, prefs). Math Games lives on knovay.com, so it's read directly.
   - Practice options: UIL Practice's bridge reads and saves uil-prefs and the Spelling voice settings. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function flash(id) { var e = document.getElementById(id); if (!e) return; e.classList.add("on"); clearTimeout(e._t); e._t = setTimeout(function () { e.classList.remove("on"); }, 1600); }
  function kb(n) { return n < 1024 ? n + " bytes" : n < 1048576 ? Math.round(n / 1024) + " KB" : (n / 1048576).toFixed(1) + " MB"; }
  function today() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function download(name, data) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  /* ---------- look */
  function look() { var m = document.cookie.match(/(?:^|;\s*)kv_look=([^;]*)/), v = m ? decodeURIComponent(m[1]).split("-") : [];
    return { t: ["device", "light", "dark"].indexOf(v[0]) >= 0 ? v[0] : "device", z: ["100", "112", "125"].indexOf(v[1]) >= 0 ? v[1] : "100" }; }
  function saveLook(t, z) {
    var host = location.hostname, dom = host === "knovay.com" || /\.knovay\.com$/.test(host) ? "; Domain=knovay.com" : "";
    document.cookie = "kv_look=" + t + "-" + z + dom + "; Path=/; Max-Age=31536000; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : "");
    var h = document.documentElement;
    if (t === "device") h.removeAttribute("data-theme"); else h.setAttribute("data-theme", t);
    h.style.zoom = z === "100" ? "" : +z / 100;
    flash("look-saved");
  }
  var L = look();
  document.querySelectorAll("input[name=theme]").forEach(function (i) { i.checked = i.value === L.t; i.addEventListener("change", function () { L = look(); saveLook(i.value, L.z); }); });
  document.querySelectorAll("input[name=size]").forEach(function (i) { i.checked = i.value === L.z; i.addEventListener("change", function () { L = look(); saveLook(L.t, i.value); }); });

  /* ---------- side index follows the scroll */
  var links = Array.prototype.slice.call(document.querySelectorAll(".toc a"));
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) links.forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id); }); });
    }, { rootMargin: "-30% 0px -60% 0px" });
    document.querySelectorAll(".sec").forEach(function (s) { io.observe(s); });
  }

  /* ---------- labs and their bridges */
  var LABS = [
    { id: "geoproof", name: "GeoProof", url: "https://geoproof.knovay.com/", c: "var(--geo)", what: "favorite proofs and quiz scores", bridge: "https://geoproof.knovay.com/knovay-bridge.html" },
    { id: "physica", name: "Physica", url: "https://physica.knovay.com/", c: "var(--phys)", what: "favorite simulators and notes", bridge: "https://physica.knovay.com/knovay-bridge.html" },
    { id: "calculo", name: "Calculo", url: "https://calculo.knovay.com/", c: "var(--calc)", what: "lessons opened and favorites", bridge: "https://calculo.knovay.com/knovay-bridge.html" },
    { id: "uil", name: "UIL Practice", url: "https://uil.knovay.com/", c: "var(--uil)", what: "practice progress in every contest", bridge: "https://uil.knovay.com/knovay-bridge.html" },
    { id: "games", name: "Math Games", url: "https://knovay.com/games/", c: "var(--games)", what: "scores and stats for each game", local: true }
  ];
  var waiters = {}, seq = 0;
  window.addEventListener("message", function (e) {
    var d = e.data; if (!d || d.kvb !== 1) return;
    var lab = LABS.filter(function (l) { return l.bridge && new URL(l.bridge).origin === e.origin; })[0];
    if (!lab) return;
    if (d.ready && lab.frame && e.source === lab.frame.contentWindow) { lab.ok = true; (lab.onready || []).forEach(function (f) { f(); }); lab.onready = []; return; }
    if (d.id && waiters[d.id]) { waiters[d.id](d); delete waiters[d.id]; }
  });
  function connect(lab) {
    if (lab.p) return lab.p;
    lab.p = new Promise(function (res, rej) {
      lab.onready = [res];
      var f = document.createElement("iframe");
      f.src = lab.bridge; f.title = lab.name + " settings link"; f.hidden = true; f.setAttribute("aria-hidden", "true"); f.tabIndex = -1;
      lab.frame = f; document.body.appendChild(f);
      setTimeout(function () { if (!lab.ok) rej(new Error("unreachable")); }, 9000);
    });
    return lab.p;
  }
  function ask(lab, msg) {
    return connect(lab).then(function () {
      return new Promise(function (res, rej) {
        var id = "q" + (++seq); msg.kvb = 1; msg.id = id;
        waiters[id] = function (d) { if (d.error) rej(new Error(d.error)); else res(d); };
        lab.frame.contentWindow.postMessage(msg, new URL(lab.bridge).origin);
        setTimeout(function () { if (waiters[id]) { delete waiters[id]; rej(new Error("no answer")); } }, 9000);
      });
    });
  }

  /* Math Games: on this same site */
  var GAMES = { mine: function (k) { return /^knovay-[a-z0-9-]+-v\d+$/.test(k) || k.indexOf("games:") === 0; }, erasable: function (k) { return /^knovay-[a-z0-9-]+-v\d+$/.test(k); } };
  function gamesKeys() { var out = []; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && GAMES.mine(k)) out.push(k); } return out.sort(); }
  function gamesRead(k) { var v = localStorage.getItem(k); try { return JSON.parse(v); } catch (e) { return v; } }
  function gamesInfo() {
    var ks = gamesKeys(), bytes = 0, saved = ks.filter(GAMES.erasable);
    ks.forEach(function (k) { bytes += k.length + (localStorage.getItem(k) || "").length; });
    return { lab: "games", keys: ks.length, saved: saved.length, bytes: bytes, summary: saved.length ? [saved.length + (saved.length === 1 ? " game" : " games") + " with saved scores"] : [] };
  }
  function labInfo(lab) { return lab.local ? Promise.resolve({ info: gamesInfo() }) : ask(lab, { op: "info" }); }
  function labExport(lab) {
    if (lab.local) { var o = {}; gamesKeys().forEach(function (k) { o[k] = gamesRead(k); }); return Promise.resolve({ data: o }); }
    return ask(lab, { op: "export" });
  }
  function labErase(lab) {
    if (lab.local) { gamesKeys().filter(GAMES.erasable).forEach(function (k) { localStorage.removeItem(k); }); return Promise.resolve({ info: gamesInfo() }); }
    return ask(lab, { op: "erase" });
  }

  /* ---------- my data */
  function drawLabs() {
    $("#labs").innerHTML = LABS.map(function (l) {
      return '<article class="lab" id="lab-' + l.id + '" style="--c:' + l.c + '"><div><h3><a href="' + l.url + '">' + l.name + '</a></h3><p class="sum waiting">Looking…</p></div>'
        + '<div class="acts"></div></article>';
    }).join("");
    LABS.forEach(function (l) { refresh(l); });
  }
  function refresh(lab) {
    var el = document.getElementById("lab-" + lab.id);
    return labInfo(lab).then(function (r) { lab.info = r.info; paint(lab); }, function () {
      el.querySelector(".sum").className = "sum"; el.querySelector(".sum").textContent = "Couldn’t reach " + lab.name + " from here. Check your connection and reload this page.";
      el.querySelector(".acts").innerHTML = "";
    });
  }
  function paint(lab, confirm, msg) {
    var el = document.getElementById("lab-" + lab.id), i = lab.info || {}, any = i.saved > 0;
    var sum = any ? (i.summary && i.summary.length ? i.summary.map(esc).join("<br>") : "Saved " + lab.what) : "Nothing saved in this browser";
    el.querySelector("div").innerHTML = '<h3><a href="' + lab.url + '">' + lab.name + "</a></h3><p class=\"sum\">" + sum + "</p>"
      + (any ? '<p class="meta">' + kb(i.bytes) + " in this browser</p>" : "") + (msg ? '<p class="say ok" role="status">' + esc(msg) + "</p>" : "");
    el.querySelector(".acts").innerHTML = (any ? '<button type="button" class="btn" data-a="dl">Download</button>' : "")
      + (any ? '<button type="button" class="btn danger" data-a="erase" aria-expanded="' + (confirm ? "true" : "false") + '">Erase…</button>' : "");
    var old = el.querySelector(".confirm"); if (old) old.remove();
    if (confirm) {
      var c = document.createElement("div"); c.className = "confirm";
      c.innerHTML = "<p>Erase " + esc(lab.name) + "’s " + esc(lab.what) + " from this browser? This can’t be undone."
        + (i.linked ? " <b>This browser is signed in to " + esc(lab.name) + ", so it also clears the progress in your account and on your other signed-in devices</b>, like Reset my progress does." : "")
        + '</p><div class="row"><button type="button" class="btn danger solid" data-a="erase-yes">Erase</button><button type="button" class="btn" data-a="erase-no">Keep it</button></div>';
      el.appendChild(c); c.querySelector("[data-a=erase-no]").focus();
    }
    el.onclick = function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var a = b.dataset.a;
      if (a === "dl") labExport(lab).then(function (r) { download("knovay-" + lab.id + "-" + today() + ".json", { lab: lab.name, saved: today(), data: r.data }); });
      else if (a === "erase") paint(lab, !el.querySelector(".confirm"));
      else if (a === "erase-no") { paint(lab); el.querySelector("[data-a=erase]").focus(); }
      else if (a === "erase-yes") { b.disabled = true; labErase(lab).then(function (r) { lab.info = r.info; paint(lab, false, "Erased from this browser."); if (lab.id === "uil") practice(); }, function () { paint(lab, false); }); }
    };
  }
  drawLabs();

  $("#dl-all").addEventListener("click", function () {
    var btn = this, out = { saved: today(), browser: {}, account: null };
    btn.disabled = true; $("#dl-all-note").textContent = "Collecting…";
    Promise.all(LABS.map(function (l) { return labExport(l).then(function (r) { out.browser[l.name] = r.data; }, function () { out.browser[l.name] = "couldn’t be reached"; }); }))
      .then(function () { return window.KVAcct && window.KVAcct.user() ? window.KVAcct.exportData().then(function (d) { out.account = d; }, function () { out.account = "couldn’t be read"; }) : null; })
      .then(function () { download("knovay-data-" + today() + ".json", out); $("#dl-all-note").textContent = window.KVAcct && window.KVAcct.user() ? "Includes your account’s data." : "Sign in above to include your account’s data."; })
      .then(function () { btn.disabled = false; }, function () { btn.disabled = false; $("#dl-all-note").textContent = "Something went wrong. Try again."; });
  });

  /* ---------- practice options (UIL Practice) */
  var UIL = LABS[3], P = null;
  function sw(id, on, label, sub) {
    return '<div class="line"><label class="t" for="' + id + '"><b>' + label + "</b><span>" + sub + '</span></label><input type="checkbox" role="switch" class="sw" id="' + id + '"' + (on ? " checked" : "") + "></div>";
  }
  function voices() { try { return speechSynthesis.getVoices().filter(function (v) { return /^en([-_]|$)/i.test(v.lang); }); } catch (e) { return []; } }
  function drawPractice() {
    var p = P, v = voices();
    $("#prac").innerHTML = '<div class="opts">'
      + '<div class="line"><label class="t" for="p-goal"><b>Daily goal</b><span>Questions a day in each contest, shown in Today’s plan</span></label>'
      + '<select id="p-goal">' + [10, 20, 30, 50].map(function (g) { return '<option value="' + g + '"' + (g === p.goal ? " selected" : "") + ">" + g + " a day</option>"; }).join("") + "</select></div>"
      + sw("p-plan", p.plan, "Today’s plan", "The goal, the week and suggested practice at the top of each contest")
      + sw("p-review", p.review, "Review schedule", "Missed questions come back the next day, then 4 and 14 days after you get them right")
      + "</div>"
      + '<h3>Spelling &amp; Vocabulary</h3><div class="opts">'
      + '<div class="line"><span class="t"><b id="p-rate-l">Reading speed</b><span>How fast words and definitions are read aloud</span></span>'
      + '<div class="seg small" role="radiogroup" aria-labelledby="p-rate-l">' + [["Slower", 0.7], ["Normal", 0.85], ["Faster", 1]].map(function (r) {
          return '<label><input type="radio" name="p-rate" value="' + r[1] + '"' + (r[1] === p.sv.rate ? " checked" : "") + "><span>" + r[0] + "</span></label>"; }).join("") + "</div></div>"
      + sw("p-auto", p.sv.auto, "Say each word when it appears", "Off: press the speaker button to hear it")
      + sw("p-readdef", p.sv.readDef, "Read the definition aloud", "Between the two readings of the word, as at the contest")
      + sw("p-showdef", p.sv.showDef, "Show the definition", "Printed under the blank")
      + '<div class="line"><label class="t" for="p-voice"><b>Voice</b><span>' + (v.length ? "From this device’s voices" : "This browser has no voices to choose from") + "</span></label>"
      + '<div class="row"><select id="p-voice"' + (v.length ? "" : " disabled") + '><option value="">Device default</option>'
      + v.map(function (x) { return '<option value="' + esc(x.name) + '"' + (x.name === p.sv.voice ? " selected" : "") + ">" + esc(x.name) + " (" + esc(x.lang) + ")</option>"; }).join("")
      + (p.sv.voice && !v.some(function (x) { return x.name === p.sv.voice; }) ? '<option value="' + esc(p.sv.voice) + '" selected>' + esc(p.sv.voice) + "</option>" : "")
      + '</select><button type="button" class="btn" id="p-test"' + (v.length ? "" : " disabled") + ">Test</button></div></div>"
      + "</div>";
    function set(o) { if (!o.sv) o.at = Math.max(Date.now(), ((P && P.at) || 0) + 1); ask(UIL, { op: "prefs", set: o }).then(function (r) { P = r.info.prefs; flash("prac-saved"); told(); }, function () { $("#prac").insertAdjacentHTML("beforeend", '<p class="say err">Couldn’t save. Reload this page and try again.</p>'); }); }
    $("#p-goal").onchange = function () { set({ goal: +this.value }); };
    $("#p-plan").onchange = function () { set({ plan: this.checked }); };
    $("#p-review").onchange = function () { set({ review: this.checked }); };
    document.querySelectorAll("input[name=p-rate]").forEach(function (i) { i.onchange = function () { set({ sv: { rate: +i.value } }); }; });
    $("#p-auto").onchange = function () { set({ sv: { auto: this.checked } }); };
    $("#p-readdef").onchange = function () { set({ sv: { readDef: this.checked } }); };
    $("#p-showdef").onchange = function () { set({ sv: { showDef: this.checked } }); };
    $("#p-voice").onchange = function () { set({ sv: { voice: this.value } }); };
    $("#p-test").onclick = function () {
      try {
        speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance("Rhythm. A strong, regular, repeated pattern of movement or sound. Rhythm.");
        var name = $("#p-voice").value, vv = voices().filter(function (x) { return x.name === name; })[0];
        if (vv) { u.voice = vv; u.lang = vv.lang; } else u.lang = "en-US";
        var r = document.querySelector("input[name=p-rate]:checked"); u.rate = r ? +r.value : 0.85;
        speechSynthesis.speak(u);
      } catch (e) {}
    };
  }
  /* account.js keeps these options with the Knovay account when you're signed in here */
  function told() { try { window.dispatchEvent(new CustomEvent("kv-uil-prefs", { detail: P })); } catch (e) {} }
  function applyUilPrefs(o) { return ask(UIL, { op: "prefs", set: o }).then(function (r) { P = r.info.prefs; drawPractice(); told(); return P; }); }
  function practice() {
    return ask(UIL, { op: "info" }).then(function (r) { P = r.info.prefs; drawPractice(); told(); },
      function () { $("#prac").innerHTML = '<p class="say err">Couldn’t reach UIL Practice from here. Check your connection and reload this page.</p>'; });
  }
  practice();
  try { speechSynthesis.addEventListener("voiceschanged", function () { if (P) drawPractice(); }); } catch (e) {}

  window.KVSettings = { labs: LABS, ask: ask, look: look, applyUilPrefs: applyUilPrefs };
})();
