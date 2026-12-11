/* knovay.com/settings/ — the Knovay account (Firebase project geoproof-a2db0, shared by GeoProof, Calculo and UIL Practice).
   Sign in, see what the account holds, download it, sign out, delete it. The account document is users/{uid}:
   GeoProof writes favorites / quizBestPct / quizStats / quizStreak, Calculo calculoFavs, UIL Practice uilSync (packed
   progress per contest) and uilTeams; UIL teams live in uilTeams/{code} with a members/{uid} row per student. */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail,
  GoogleAuthProvider, signInWithPopup, signOut, deleteUser, reauthenticateWithPopup, reauthenticateWithCredential, EmailAuthProvider }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, deleteDoc, collection, query, where, getDocs }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const CFG = {
  apiKey: "AIzaSyB2YooHATeNcu_3lYzL7vOjTwpDDlP6I1U",
  authDomain: "geoproof-a2db0.firebaseapp.com",
  projectId: "geoproof-a2db0",
  storageBucket: "geoproof-a2db0.firebasestorage.app",
  messagingSenderId: "504119803431",
  appId: "1:504119803431:web:87f82a578f16367801d802"
};
/* The one account that can open knovay.com/inbox/, recognised by the SHA-256 of its lower-cased email so the address is not
   published here. It only decides whether the "Open the inbox" button shows; the Firestore rules decide who can read the inbox. */
const INBOX_OWNER_SHA256 = "89ae760bcb348e3241b0a85120d9250b7b1f6636af66101effe0b0a777beceeb";
const sha256 = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("");
const UIL_NAMES = { "ns-practice-v1": "Number Sense", "ca-practice-v1": "Calculator Applications", "ma-practice-v1": "Mathematics", "sc-practice-v1": "Science",
  "cs-practice-v1": "Computer Science", "csp-practice-v1": "Computer Science Programming", "acct-practice-v1": "Accounting", "sv-practice-v1": "Spelling & Vocabulary", "lc-practice-v1": "Literary Criticism",
  "ss-practice-v1": "Social Studies", "cie-practice-v1": "Current Issues & Events", "ce-practice-v1": "Copy Editing",
  "rw-practice-v1": "Ready Writing", "ew-practice-v1": "Editorial Writing", "fw-practice-v1": "Feature Writing", "nw-practice-v1": "News Writing", "hw-practice-v1": "Headline Writing",
  "apns-practice-v1": "A+ Number Sense", "apca-practice-v1": "A+ Calculator Applications", "apma-practice-v1": "A+ Mathematics", "apsc-practice-v1": "A+ Science",
  "apmg-practice-v1": "A+ Maps, Graphs & Charts", "apss-practice-v1": "A+ Social Studies", "apds-practice-v1": "A+ Dictionary Skills", "apls-practice-v1": "A+ Listening", "apart-practice-v1": "A+ Art", "apmm-practice-v1": "A+ Music Memory",
  "apsp-practice-v1": "A+ Spelling", "apcp-practice-v1": "A+ Chess Puzzle", "aprw-practice-v1": "A+ Ready Writing", "aped-practice-v1": "A+ Editorial Writing",
  "apcw-practice-v1": "A+ Creative Writing", "apim-practice-v1": "A+ Impromptu Speaking", "apst-practice-v1": "A+ Storytelling",
  "apor-practice-v1": "A+ Oral Reading", "apmo-practice-v1": "A+ Modern Oratory" };

const box = document.getElementById("acct");
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const num = v => (isFinite(+v) ? +v : 0);
let inboxOwner = false;
let app, auth, db, user = null, view = "start", note = "", busy = false, holds = null;
try { app = initializeApp(CFG, "settings"); auth = getAuth(app); db = getFirestore(app); }
catch (e) { box.innerHTML = '<p class="say err">Accounts can’t load right now. Check your connection and reload this page.</p>'; }

function why(err) {
  const c = (err && err.code) || "";
  if (c === "auth/unauthorized-domain" || c === "auth/operation-not-allowed") return "Google sign-in isn’t available here yet. Use your email and password instead.";
  if (c === "auth/popup-closed-by-user" || c === "auth/cancelled-popup-request") return "";
  if (c === "auth/popup-blocked") return "Your browser blocked the Google window. Allow pop-ups for knovay.com, or use your email.";
  if (["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found", "auth/invalid-login-credentials"].includes(c)) return "That email and password don’t match an account. Check them, or make an account.";
  if (c === "auth/email-already-in-use") return "There’s already an account with that email. Sign in instead.";
  if (c === "auth/weak-password") return "Use a password of 6 characters or more.";
  if (c === "auth/invalid-email") return "That doesn’t look like an email address.";
  if (c === "auth/too-many-requests") return "Too many tries. Wait a minute and try again.";
  if (c === "auth/network-request-failed" || c === "unavailable") return "No connection. Check your internet and try again.";
  if (c === "auth/user-mismatch") return "That’s a different account. Sign in with the account you’re deleting.";
  return "Something went wrong (" + (c || "unknown") + "). Try again.";
}
const G = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.3 5.7c4.3-3.9 7-9.8 7-17.1z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.3-5.7c-2 1.4-4.7 2.3-8.6 2.3-6.3 0-11.6-4.2-13.5-10l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>';

/* ---------- what the account holds */
async function unpack(d) {
  if (typeof d !== "string") return d;
  if (d.startsWith("j:")) return JSON.parse(d.slice(2));
  if (d.startsWith("z:") && "DecompressionStream" in window) {
    const bin = Uint8Array.from(atob(d.slice(2)), c => c.charCodeAt(0));
    const txt = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
    return JSON.parse(txt);
  }
  return d;
}
async function readAccount() {
  const snap = await getDoc(doc(db, "users", user.uid));
  const data = snap.exists() ? snap.data() : {};
  let coached = [];
  try { const q = await getDocs(query(collection(db, "uilTeams"), where("coach", "==", user.uid))); coached = q.docs.map(d => ({ code: d.id, ...d.data() })); } catch (e) {}
  return { data, coached };
}
function summarize(a) {
  const d = a.data || {}, out = [];
  const g = [];
  if (Array.isArray(d.favorites) && d.favorites.length) g.push(d.favorites.length + (d.favorites.length === 1 ? " favorite proof" : " favorite proofs"));
  if (num(d.quizBestPct)) g.push("best quiz round " + num(d.quizBestPct) + "%");
  if (d.quizStats && typeof d.quizStats === "object") { let r = 0, w = 0; for (const k in d.quizStats) { r += num(d.quizStats[k] && d.quizStats[k].r); w += num(d.quizStats[k] && d.quizStats[k].w); } if (r + w) g.push((r + w) + " quiz answers"); }
  out.push(["GeoProof", g.length ? g.join(", ") : "Nothing saved"]);
  const cf = Array.isArray(d.calculoFavs) ? d.calculoFavs.length : 0;
  out.push(["Calculo", cf ? cf + (cf === 1 ? " favorite" : " favorites") : "Nothing saved"]);
  const u = [], keys = Object.keys(d.uilSync || {}).filter(k => UIL_NAMES[k]);
  if (keys.length) u.push("progress in " + keys.length + (keys.length === 1 ? " contest" : " contests") + " (" + keys.map(k => UIL_NAMES[k]).join(", ") + ")");
  const tm = Object.keys(d.uilTeams || {}).length;
  if (tm) u.push("on " + tm + (tm === 1 ? " team" : " teams"));
  if (a.coached.length) u.push("coach of " + a.coached.map(t => "“" + t.name + "”").join(", "));
  if (d.uilPrefs && d.uilPrefs.goal) u.push("practice options (goal " + num(d.uilPrefs.goal) + " a day)");
  out.push(["UIL Practice", u.length ? u.join("; ") : "Nothing saved"]);
  return out;
}
// writing a student sent a coach (uilTeams/{code}/members/{uid}/work/{id}): Firestore doesn't delete it with the row
async function deleteWork(code, u) {
  try { const ws = await getDocs(collection(db, "uilTeams", code, "members", u, "work")); for (const w of ws.docs) await deleteDoc(doc(db, "uilTeams", code, "members", u, "work", w.id)); } catch (e) {}
}
async function exportData() {
  if (!user) return null;
  const a = await readAccount(), d = JSON.parse(JSON.stringify(a.data || {}));
  if (d.uilSync) for (const k in d.uilSync) { try { d.uilSync[k] = { ...d.uilSync[k], d: await unpack(d.uilSync[k].d) }; } catch (e) {} }
  const sent = {};
  for (const code of Object.keys(d.uilTeams || {})) {
    try { const ws = await getDocs(collection(db, "uilTeams", code, "members", user.uid, "work")); if (ws.docs.length) sent[code] = ws.docs.map(w => ({ id: w.id, ...w.data() })); } catch (e) {}
  }
  return { email: user.email || null, uid: user.uid, account: d, teamsYouCoach: a.coached, ...(Object.keys(sent).length ? { writingSentToCoaches: sent } : {}) };
}
window.KVAcct = { user: () => user, exportData };

/* ---------- drawing */
function draw() {
  if (!auth) return;
  if (!user) {
    if (view === "email" || view === "new" || view === "reset") {
      const t = view === "new" ? "Make an account" : view === "reset" ? "Reset your password" : "Sign in with email";
      box.innerHTML = `<form class="form" id="f" novalidate><h3 style="margin:0">${t}</h3>
        <label>Email<input type="email" id="f-email" autocomplete="email" required></label>
        ${view === "reset" ? "" : `<label>Password<input type="password" id="f-pass" autocomplete="${view === "new" ? "new-password" : "current-password"}" required minlength="6"></label>`}
        <div class="row"><button type="submit" class="btn pri"${busy ? " disabled" : ""}>${view === "new" ? "Make my account" : view === "reset" ? "Send the reset email" : "Sign in"}</button>
        <button type="button" class="btn lnk" data-v="start">Back</button></div>
        <div class="row">${view !== "email" ? '<button type="button" class="btn lnk" data-v="email">I have an account</button>' : '<button type="button" class="btn lnk" data-v="new">Make an account</button><button type="button" class="btn lnk" data-v="reset">Forgot your password?</button>'}</div>
        <p class="say ${note && note.ok ? "ok" : "err"}" role="status">${note ? esc(note.t || note) : ""}</p></form>`;
      const f = box.querySelector("#f"); f.querySelector("#f-email").focus();
      f.onsubmit = async e => {
        e.preventDefault(); if (busy) return;
        const email = f.querySelector("#f-email").value.trim(), pass = f.querySelector("#f-pass") ? f.querySelector("#f-pass").value : "";
        busy = true; note = "";
        try {
          if (view === "reset") { await sendPasswordResetEmail(auth, email); note = { ok: 1, t: "Check your email for a link to set a new password." }; }
          else if (view === "new") await createUserWithEmailAndPassword(auth, email, pass);
          else await signInWithEmailAndPassword(auth, email, pass);
        } catch (err) { note = why(err); }
        busy = false; if (!user) { const keep = email; draw(); const i = box.querySelector("#f-email"); if (i) i.value = keep; }
      };
    } else {
      box.innerHTML = `<div class="row"><button type="button" class="btn pri gbtn" id="g">${G}Continue with Google</button><button type="button" class="btn" data-v="email">Use email</button></div>
        <p class="say err" role="status">${note ? esc(note.t || note) : ""}</p>`;
      box.querySelector("#g").onclick = async () => { note = ""; try { await signInWithPopup(auth, new GoogleAuthProvider()); } catch (err) { note = why(err); draw(); } };
    }
    box.onclick = e => { const b = e.target.closest("[data-v]"); if (b) { view = b.dataset.v; note = ""; draw(); } };
    return;
  }
  const name = user.displayName || user.email || "Your account", initial = (name.trim()[0] || "K").toUpperCase();
  const list = holds ? summarize(holds).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("") : '<dt class="waiting">Reading your account…</dt><dd></dd>';
  box.innerHTML = `<div class="who"><span class="av" aria-hidden="true">${user.photoURL ? `<img src="${esc(user.photoURL)}" alt="" referrerpolicy="no-referrer">` : esc(initial)}</span>
      <span><b>${esc(user.email || name)}</b><span>Signed in on this page</span></span></div>
    <h3 style="margin-top:0">In your account</h3><dl class="holds">${list}</dl>
    <div class="row"><button type="button" class="btn" id="a-dl">Download account data</button><button type="button" class="btn" id="a-out">Sign out</button>${inboxOwner ? '<a class="btn pri" href="../inbox/">Open the inbox</a>' : ""}</div>
    <p class="say" role="status" id="a-say"></p>
    <div class="danger-zone">${view === "delete" ? deletePanel() : `<h3>Delete your account</h3><p class="note" style="margin:0 0 12px">Removes your sign-in and everything saved in it, for every lab that uses it.</p>
      <button type="button" class="btn danger" id="a-del">Delete account…</button>`}</div>`;
  box.querySelector("#a-dl").onclick = async () => {
    const s = box.querySelector("#a-say"); s.className = "say"; s.textContent = "Collecting…";
    try { const d = await exportData(); const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: "application/json" }));
      const t = new Date(); a.download = `knovay-account-${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}.json`;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); s.textContent = "";
    } catch (err) { s.className = "say err"; s.textContent = why(err); }
  };
  box.querySelector("#a-out").onclick = () => { view = "start"; signOut(auth); };
  const del = box.querySelector("#a-del"); if (del) del.onclick = () => { view = "delete"; note = ""; draw(); box.querySelector("#d-cancel").focus(); };
  if (view === "delete") wireDelete();
}
function needsPassword() { return user.providerData.some(p => p.providerId === "password") && !user.providerData.some(p => p.providerId === "google.com"); }
function deletePanel() {
  const coached = holds && holds.coached.length ? `<li>the ${holds.coached.length === 1 ? "team" : "teams"} you coach in UIL Practice (${holds.coached.map(t => esc("“" + t.name + "”")).join(", ")}) and your students’ rows in ${holds.coached.length === 1 ? "it" : "them"}</li>` : "";
  return `<h3>Delete your account for good?</h3>
    <p style="margin:0">This deletes, and can’t be undone:</p>
    <ul><li>your sign-in (${esc(user.email || "this account")})</li><li>GeoProof favorites and quiz scores, and Calculo favorites saved in the account</li>
      <li>your UIL Practice progress in the account, your place on any team and any writing you sent a coach</li>${coached}</ul>
    <p class="note" style="margin:0 0 14px">What each lab saved in a browser stays there; erase it under My data. Physica accounts are separate and aren’t affected.</p>
    ${needsPassword() ? '<div class="form" style="margin:0 0 12px"><label>Your password, to confirm<input type="password" id="d-pass" autocomplete="current-password"></label></div>' : ""}
    <div class="row"><button type="button" class="btn danger solid" id="d-yes"${busy ? " disabled" : ""}>Delete my account</button><button type="button" class="btn" id="d-cancel">Keep it</button></div>
    <p class="say err" role="status" id="d-say">${note ? esc(note.t || note) : ""}</p>`;
}
function wireDelete() {
  box.querySelector("#d-cancel").onclick = () => { view = "start"; note = ""; draw(); };
  box.querySelector("#d-yes").onclick = async () => {
    if (busy) return; busy = true; note = "";
    const say = t => { const s = box.querySelector("#d-say"); if (s) s.textContent = t; };
    box.querySelector("#d-yes").disabled = true; say("");
    try {
      // a fresh sign-in first, so the last step (deleting the sign-in) isn't refused halfway through
      if (needsPassword()) {
        const p = box.querySelector("#d-pass").value;
        if (!p) { busy = false; box.querySelector("#d-yes").disabled = false; say("Type your password to confirm."); return; }
        await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, p));
      } else if (Date.now() - Date.parse(user.metadata.lastSignInTime || 0) > 4 * 60 * 1000) {
        await reauthenticateWithPopup(user, new GoogleAuthProvider());
      }
      const uid = user.uid, a = holds || await readAccount();
      for (const t of a.coached) {   // teams you coach: students' rows, then the team
        try { const ms = await getDocs(collection(db, "uilTeams", t.code, "members"));
          for (const m of ms.docs) { await deleteWork(t.code, m.id); await deleteDoc(m.ref); }
          await deleteDoc(doc(db, "uilTeams", t.code)); } catch (e) {}
      }
      for (const code of Object.keys((a.data && a.data.uilTeams) || {})) { await deleteWork(code, uid); try { await deleteDoc(doc(db, "uilTeams", code, "members", uid)); } catch (e) {} }
      await deleteDoc(doc(db, "users", uid));
      view = "deleted";   // the sign-out that follows shows the confirmation
      await deleteUser(user);
    } catch (err) { if (view === "deleted") view = "delete"; note = why(err); }
    busy = false; if (user) draw();
  };
}

if (auth) onAuthStateChanged(auth, async u => {
  user = u; holds = null; inboxOwner = false;
  if (!u) { if (view === "deleted") { box.innerHTML = '<p class="say ok" role="status">Your account is deleted. If a lab still shows you signed in, sign out there.</p><div class="row" style="margin-top:12px"><button type="button" class="btn" data-v="start">Done</button></div>'; box.onclick = e => { if (e.target.closest("[data-v]")) { view = "start"; draw(); } }; return; } if (view !== "email" && view !== "new" && view !== "reset") view = "start"; draw(); return; }
  if (view !== "delete") view = "start";
  note = ""; draw();
  try { inboxOwner = (await sha256((u.email || "").toLowerCase())) === INBOX_OWNER_SHA256; } catch (e) { inboxOwner = false; }
  try { holds = await readAccount(); } catch (e) { holds = { data: {}, coached: [] }; }
  if (user === u) { draw(); syncPrefs(); }
});

/* ---------- UIL Practice options follow the account (users/{uid}.uilPrefs), as they do on uil.knovay.com:
   settings.js reports what UIL Practice holds in this browser; the copy changed last ("at") wins */
let uilPrefs = null, prefsBusy = false;
window.addEventListener("kv-uil-prefs", e => { uilPrefs = e.detail; syncPrefs(); });
async function syncPrefs() {
  if (!user || !db || !uilPrefs || !holds || prefsBusy) return;
  prefsBusy = true;
  try {
    const cloud = holds.data && holds.data.uilPrefs, ca = cloud ? num(cloud.at) : 0, la = num(uilPrefs.at);
    if (cloud && ca > la && window.KVSettings && window.KVSettings.applyUilPrefs) {
      const o = { at: ca }; for (const k of ["goal", "plan", "review"]) if (k in cloud) o[k] = cloud[k];
      await window.KVSettings.applyUilPrefs(o);
    } else if (la > ca) {
      const o = { goal: num(uilPrefs.goal), plan: uilPrefs.plan !== false, review: uilPrefs.review !== false, at: la };
      await setDoc(doc(db, "users", user.uid), { uilPrefs: o }, { merge: true });
      holds.data = Object.assign({}, holds.data, { uilPrefs: o });
    }
  } catch (e) {} finally { prefsBusy = false; }
}
