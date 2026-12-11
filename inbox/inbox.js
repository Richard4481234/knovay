/* knovay.com/inbox/ — issue reports (feedback) and home-page feedback (survey) from Firestore project geoproof-a2db0,
   for the owner only: the rules let just that account read them, mark them (status: read / done) and delete them.
   Signs in with the same Firebase app name as knovay.com/settings/, so a sign-in there carries over here. */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signOut }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, query, orderBy, limit, onSnapshot, doc, updateDoc, deleteDoc, deleteField, serverTimestamp }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const CFG = {
  apiKey: "AIzaSyB2YooHATeNcu_3lYzL7vOjTwpDDlP6I1U",
  authDomain: "geoproof-a2db0.firebaseapp.com",
  projectId: "geoproof-a2db0",
  storageBucket: "geoproof-a2db0.firebasestorage.app",
  messagingSenderId: "504119803431",
  appId: "1:504119803431:web:87f82a578f16367801d802"
};
/* The owner account is recognised by the SHA-256 of its lower-cased email, so the address is not published in this file.
   This only decides what the page shows; the Firestore rules are what protect the messages. */
const OWNER_SHA256 = "89ae760bcb348e3241b0a85120d9250b7b1f6636af66101effe0b0a777beceeb";
const sha256 = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("");
const COLS = { feedback: "Issue report", survey: "Feedback form" };
const STEP = 200;   // messages loaded per collection, more on request

const $ = s => document.querySelector(s);
const app$ = $("#app"), me$ = $("#me");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const G = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.1 5.3-4.6 7l7.1 5.5c4.2-3.9 7.2-9.6 7.2-17z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.1-5.5c-2 1.4-4.6 2.2-8.8 2.2-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>';

let auth, db, user = null, unsub = [], max = STEP, loaded = { feedback: false, survey: false }, full = { feedback: false, survey: false };
const items = new Map();   // "col/id" -> {col, id, d}
let owner = false;   // the signed-in account is the owner (see OWNER_SHA256)
let show = "todo", from = "all", site = "", asking = "", note = "", failed = "";
try { const app = initializeApp(CFG, "settings"); auth = getAuth(app); db = getFirestore(app); }
catch (e) { app$.innerHTML = '<div class="gate"><p class="say err">The inbox can’t load right now. Check your connection and reload.</p></div>'; }

/* ---------- signing in */
function gate(html) { app$.innerHTML = '<div class="gate">' + html + "</div>"; }
function signInView(msg) {
  me$.innerHTML = "";
  gate('<h2>Sign in to read your inbox</h2><p>Only the Knovay owner account can open it.</p>'
    + '<button type="button" class="btn gbtn" id="g">' + G + "Sign in with Google</button>" + (msg ? '<p class="say err">' + esc(msg) + "</p>" : ""));
  $("#g").onclick = () => signInWithPopup(auth, new GoogleAuthProvider()).catch(e => {
    const c = e && e.code || "";
    if (c === "auth/popup-closed-by-user" || c === "auth/cancelled-popup-request") return;
    signInView(c === "auth/popup-blocked" ? "Your browser blocked the Google window. Allow pop-ups for knovay.com and try again." : "Sign-in didn’t work (" + (c || "unknown") + "). Try again.");
  });
}
if (auth) onAuthStateChanged(auth, async u => {
  const ok = !!u && (await sha256((u.email || "").toLowerCase())) === OWNER_SHA256;
  if (auth.currentUser !== u) return;   // the account changed while the check ran
  user = u; owner = ok; unsub.forEach(f => f()); unsub = []; items.clear(); loaded = { feedback: false, survey: false };
  if (!u) return signInView();
  me$.innerHTML = "Signed in as <b>" + esc(u.email || "") + '</b><button type="button" class="btn lnk" id="out">Sign out</button>';
  $("#out").onclick = () => signOut(auth);
  if (!owner) {
    return gate('<h2>This inbox is private</h2><p>You’re signed in as ' + esc(u.email || "another account") + ", which isn’t the Knovay owner account. Sign out, then sign in as the owner.</p>");
  }
  listen();
});

/* ---------- reading: both collections, live, newest first */
function listen() {
  unsub.forEach(f => f()); unsub = [];
  app$.innerHTML = '<p class="waiting gate">Loading messages…</p>';
  for (const col of Object.keys(COLS)) {
    unsub.push(onSnapshot(query(collection(db, col), orderBy("createdAt", "desc"), limit(max)), snap => {
      for (const k of [...items.keys()]) if (k.startsWith(col + "/")) items.delete(k);
      snap.forEach(s => items.set(col + "/" + s.id, { col, id: s.id, d: s.data() }));
      loaded[col] = true; full[col] = snap.size < max; failed = "";
      render();
    }, err => {
      failed = (err && err.code) === "permission-denied"
        ? "Firestore refused to show the " + (col === "feedback" ? "issue reports" : "feedback") + ". The inbox rules may not be published yet."
        : "Couldn’t load messages (" + ((err && err.code) || "error") + "). Check your connection.";
      loaded[col] = true; render();
    }));
  }
}

/* ---------- what's shown */
const statusOf = it => it.d.status === "done" ? "done" : it.d.status === "read" ? "read" : "new";
const siteOf = it => it.col === "survey" ? "Knovay home" : (String(it.d.site || "").trim() || "Unknown site");
const when = it => { const t = it.d.createdAt && it.d.createdAt.toDate ? it.d.createdAt.toDate() : null; return t; };
function fmtWhen(t) {
  if (!t) return "just now";
  const d = (Date.now() - t.getTime()) / 864e5;
  const opts = d < 300 ? { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" } : { year: "numeric", month: "short", day: "numeric" };
  return t.toLocaleString(undefined, opts);
}
function inView(it) {
  const s = statusOf(it);
  if (show === "todo" && s === "done") return false;
  if (show === "new" && s !== "new") return false;
  if (show === "done" && s !== "done") return false;
  if (from !== "all" && it.col !== from) return false;
  if (site && siteOf(it) !== site) return false;
  return true;
}
const link = u => /^https?:\/\//i.test(u) ? '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + esc(u.replace(/^https?:\/\//i, "").slice(0, 90)) + "</a>" : esc(u);
const mail = e => /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(e) ? '<a href="mailto:' + esc(e) + '?subject=' + encodeURIComponent("Re: your note to Knovay") + '">' + esc(e) + "</a>" : esc(e);

function render() {
  if (!user || !owner) return;
  const all = [...items.values()].sort((a, b) => (when(b) || new Date(8.64e15)) - (when(a) || new Date(8.64e15)));
  const cnt = f => all.filter(f).length;
  const newN = cnt(it => statusOf(it) === "new");
  document.title = (newN ? "(" + newN + ") " : "") + "Inbox | Knovay";
  const byShow = it => { const s = statusOf(it); return show === "todo" ? s !== "done" : show === "new" ? s === "new" : show === "done" ? s === "done" : true; };
  const sites = {}; for (const it of all) if (byShow(it) && (from === "all" || it.col === from)) sites[siteOf(it)] = (sites[siteOf(it)] || 0) + 1;
  const pick = (name, key, val, label, n, isNew) => '<li><button type="button" data-' + name + '="' + esc(val) + '" aria-pressed="' + (key === val) + '">' + esc(label)
    + '<span class="n' + (isNew && n ? " new" : "") + '">' + n + "</span></button></li>";
  const list = all.filter(inView);
  const title = { todo: "To do", new: "New", done: "Done", all: "Everything" }[show];
  const ready = loaded.feedback && loaded.survey;
  app$.innerHTML = '<div class="layout"><aside class="rail" aria-label="Filters">'
    + '<div><h2 id="h-show">Show</h2><ul class="pick" aria-labelledby="h-show">'
    + pick("show", show, "todo", "To do", cnt(it => statusOf(it) !== "done"))
    + pick("show", show, "new", "New", newN, true)
    + pick("show", show, "done", "Done", cnt(it => statusOf(it) === "done"))
    + pick("show", show, "all", "Everything", all.length) + "</ul></div>"
    + '<div><h2 id="h-from">From</h2><ul class="pick" aria-labelledby="h-from">'
    + pick("from", from, "all", "Both", cnt(byShow))
    + pick("from", from, "feedback", "Issue reports", cnt(it => it.col === "feedback" && byShow(it)))
    + pick("from", from, "survey", "Home page feedback", cnt(it => it.col === "survey" && byShow(it))) + "</ul></div>"
    + (Object.keys(sites).length > 1 || site ? '<div><h2 id="h-site">Site</h2><ul class="pick" aria-labelledby="h-site">' + pick("site", site, "", "Every site", Object.values(sites).reduce((a, b) => a + b, 0))
      + Object.entries(sites).sort((a, b) => b[1] - a[1]).map(([s, n]) => pick("site", site, s, s, n)).join("") + "</ul></div>" : "")
    + '</aside><main><div class="bar"><h2>' + esc(title) + '</h2><div class="row">'
    + (list.some(it => statusOf(it) === "new") ? '<button type="button" class="btn" id="allRead">Mark these read</button>' : "")
    + '</div></div><p class="say' + (failed || note.startsWith("!") ? " err" : " ok") + '" role="status">' + esc(failed || note.replace(/^!/, "")) + "</p>"
    + (!ready ? '<p class="waiting">Loading messages…</p>' : !list.length ? '<p class="empty-list">' + (show === "new" || show === "todo" ? "Nothing waiting. New reports appear here as they arrive." : "No messages here.") + "</p>"
      : '<ol class="msgs">' + list.map(row).join("") + "</ol>")
    + ((!full.feedback || !full.survey) && ready ? '<div class="more"><button type="button" class="btn" id="more">Load older messages</button></div>' : "")
    + "</main></div>";
  for (const b of app$.querySelectorAll("[data-show]")) b.onclick = () => { show = b.dataset.show; note = ""; render(); };
  for (const b of app$.querySelectorAll("[data-from]")) b.onclick = () => { from = b.dataset.from; note = ""; render(); };
  for (const b of app$.querySelectorAll("[data-site]")) b.onclick = () => { site = b.dataset.site; note = ""; render(); };
  const ar = $("#allRead"); if (ar) ar.onclick = () => { const n = list.filter(it => statusOf(it) === "new"); n.forEach(it => mark(it, "read", true)); note = n.length + " marked read."; render(); };
  const mo = $("#more"); if (mo) mo.onclick = () => { max += STEP; listen(); };
  for (const b of app$.querySelectorAll(".item [data-act]")) b.onclick = () => act(b.closest(".item").dataset.k, b.dataset.act);
}
function row(it) {
  const d = it.d, s = statusOf(it), k = it.col + "/" + it.id, msg = String(d.message || "").trim();
  const stars = it.col === "survey" && d.rating ? '<span class="stars" aria-label="Rated ' + (+d.rating) + ' of 5">' + "★".repeat(+d.rating) + "<i>" + "★".repeat(Math.max(0, 5 - d.rating)) + "</i></span>" : "";
  const acts = (s === "new" ? '<button type="button" class="btn" data-act="read">Mark read</button>' : s === "read" ? '<button type="button" class="btn" data-act="new">Mark new</button>' : "")
    + (s === "done" ? '<button type="button" class="btn" data-act="reopen">Reopen</button>' : '<button type="button" class="btn pri" data-act="done">Done</button>')
    + '<button type="button" class="btn lnk" data-act="ask">Delete</button>';
  return '<li class="item ' + s + '" data-k="' + esc(k) + '">'
    + '<div class="top"><span class="site">' + esc(siteOf(it)) + '</span><span class="kind">' + COLS[it.col] + "</span>" + stars
    + '<span class="when">' + esc(fmtWhen(when(it))) + "</span>" + (s === "new" ? '<span class="vh">New</span>' : s === "done" ? '<span class="kind">Done</span>' : "") + "</div>"
    + '<p class="body' + (msg ? "" : " empty") + '">' + (msg ? esc(msg) : "No message, just a rating.") + "</p>"
    + (d.email || d.page ? '<div class="from">' + (d.email ? "<span>Reply to " + mail(String(d.email)) + "</span>" : "") + (d.page ? "<span>On " + link(String(d.page)) + "</span>" : "") + "</div>" : "")
    + (d.ua ? "<details><summary>Browser</summary><p>" + esc(d.ua) + "</p></details>" : "")
    + '<div class="acts">' + acts + "</div>"
    + (asking === k ? '<div class="sure" role="group" aria-label="Delete this message"><p>Delete this message for good? It can’t be brought back.</p><button type="button" class="btn danger solid" data-act="del">Delete</button><button type="button" class="btn" data-act="keep">Keep it</button></div>' : "")
    + "</li>";
}

/* ---------- marking and deleting (the rules allow only status and statusAt to change) */
function mark(it, s, quiet) {
  const ref = doc(db, it.col, it.id);
  const p = s === "new" ? updateDoc(ref, { status: deleteField(), statusAt: serverTimestamp() }) : updateDoc(ref, { status: s, statusAt: serverTimestamp() });
  p.catch(e => { note = "!Couldn’t save that (" + ((e && e.code) || "error") + ")."; render(); });
  if (!quiet) render();
}
function act(k, a) {
  const it = items.get(k); if (!it) return;
  if (a === "ask") { asking = k; render(); const b = app$.querySelector('.item[data-k="' + CSS.escape(k) + '"] [data-act=keep]'); if (b) b.focus(); return; }
  if (a === "keep") { asking = ""; render(); return; }
  if (a === "del") {
    asking = "";
    deleteDoc(doc(db, it.col, it.id)).then(() => { note = "Deleted."; render(); }, e => { note = "!Couldn’t delete it (" + ((e && e.code) || "error") + ")."; render(); });
    return;
  }
  note = "";
  mark(it, a === "reopen" ? "read" : a, false);
}
