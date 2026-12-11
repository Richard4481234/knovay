// Client-compatibility tests for Firestore security rules. Each "works" test performs a Firestore operation exactly
// as one of the sites' clients does it (file and line in docs/m1.6/firebase-owner-checklist.md); each "refused" test
// is something no client does and nobody should be able to do. Run against the emulator only:
//   npx firebase-tools@13 emulators:exec --config firebase/firebase.json --only firestore --project demo-knovay \
//     "node --test 'tests/rules/*.test.mjs'"
// Which rules are tested:
//   RULES_GEOPROOF=path  a complete rules file for project geoproof-a2db0 (the merged candidate, once it exists);
//                        default: firebase/firestore.rules.proposed plus tests/rules/fixtures/client-derived-extra.rules
//   RULES_PHYSICA=path   a complete rules file for project physica-69f62; default: the client-derived fixture.
// The defaults exist only so this suite can run before the production rules are available; they are not candidates.
import test, { before, after, beforeEach, describe } from 'node:test';
import fs from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, addDoc, getDoc, getDocs, updateDoc, deleteDoc, collection, query, where, orderBy, limit, serverTimestamp, increment, deleteField, arrayUnion, runTransaction } from 'firebase/firestore';

const HOST = process.env.FIRESTORE_EMULATOR_HOST;
const skip = !HOST && 'set FIRESTORE_EMULATOR_HOST (run through firebase emulators:exec)';
const OWNER = 'test-owner-uid';
const here = (p) => new URL(p, import.meta.url);
function geoproofRules() {
  if (process.env.RULES_GEOPROOF) return fs.readFileSync(process.env.RULES_GEOPROOF, 'utf8').replace(/OWNER_UID/g, OWNER);
  const base = fs.readFileSync(here('../../firebase/firestore.rules.proposed'), 'utf8');
  const extra = fs.readFileSync(here('./fixtures/client-derived-extra.rules'), 'utf8');
  const end = base.lastIndexOf('  }\n}');
  return (base.slice(0, end) + extra + base.slice(end)).replace(/OWNER_UID/g, OWNER);
}
const physicaRules = () => fs.readFileSync(process.env.RULES_PHYSICA || here('./fixtures/client-derived.physica-69f62.rules'), 'utf8');

let gp, ph;
before(async () => {
  if (skip) return;
  const [host, port] = HOST.split(':');
  gp = await initializeTestEnvironment({ projectId: 'demo-knovay-compat', firestore: { host, port: +port, rules: geoproofRules() } });
  ph = await initializeTestEnvironment({ projectId: 'demo-physica-compat', firestore: { host, port: +port, rules: physicaRules() } });
});
after(async () => { if (gp) await gp.cleanup(); if (ph) await ph.cleanup(); });
beforeEach(async () => { if (gp) await gp.clearFirestore(); if (ph) await ph.clearFirestore(); });

const anon = (e = gp) => e.unauthenticatedContext().firestore();
const as = (uid, e = gp) => e.authenticatedContext(uid).firestore();
const seed = (path, data, e = gp) => e.withSecurityRulesDisabled(async (c) => setDoc(doc(c.firestore(), path), data));
// exactly the issue report the GeoProof, UIL Practice and Math Games widgets build (geoproof/auth.js:25 and the same in uil-firebase.js:36, games-firebase.js:37)
const report = (site) => ({ message: 'The answer key for question 12 looks wrong', email: '', site, page: 'https://uil.knovay.com/number-sense/', ua: 'Mozilla/5.0', createdAt: serverTimestamp() });

describe('geoproof-a2db0: issue reports, ratings and the owner inbox', () => {
  test('works: every site\'s "Report an issue" and the homepage rating', { skip }, async () => {
    for (const site of ['Knovay', 'GeoProof', 'UIL Practice', 'Math Games']) await assertSucceeds(addDoc(collection(anon(), 'feedback'), report(site)));
    await assertSucceeds(addDoc(collection(as('student'), 'feedback'), report('GeoProof')));   // signed-in senders too
    await assertSucceeds(addDoc(collection(anon(), 'survey'), { rating: 5, message: 'Helped with AP Physics', email: '', ua: 'Mozilla/5.0', createdAt: serverTimestamp() }));
  });
  test('works: the owner inbox lists newest first, marks, clears the mark and deletes (inbox.js:61, 156, 166); responses.html lists ratings', { skip }, async () => {
    await seed('feedback/a', { message: 'm', createdAt: new Date() }); await seed('survey/b', { rating: 4, createdAt: new Date() });
    await assertSucceeds(getDocs(query(collection(as(OWNER), 'feedback'), orderBy('createdAt', 'desc'), limit(200))));
    await assertSucceeds(getDocs(query(collection(as(OWNER), 'survey'), orderBy('createdAt', 'desc'))));
    await assertSucceeds(updateDoc(doc(as(OWNER), 'feedback/a'), { status: 'done', statusAt: serverTimestamp() }));
    await assertSucceeds(updateDoc(doc(as(OWNER), 'feedback/a'), { status: deleteField(), statusAt: serverTimestamp() }));
    await assertSucceeds(deleteDoc(doc(as(OWNER), 'survey/b')));
  });
  test('refused: reading or changing reports as anyone but the owner, and malicious reports', { skip }, async () => {
    await seed('feedback/a', { message: 'm', createdAt: new Date() });
    await assertFails(getDocs(collection(anon(), 'feedback')));
    await assertFails(getDoc(doc(as('student'), 'feedback/a')));
    await assertFails(updateDoc(doc(as('student'), 'feedback/a'), { status: 'done' }));
    await assertFails(deleteDoc(doc(as('student'), 'feedback/a')));
    await assertFails(addDoc(collection(anon(), 'feedback'), { ...report('x'), message: 'x'.repeat(5001) }));
    await assertFails(addDoc(collection(anon(), 'feedback'), { ...report('x'), message: '<script>'.repeat(1), extra: { nested: true } }));
    await assertFails(addDoc(collection(anon(), 'feedback'), { ...report('x'), createdAt: new Date('2000-01-01') }));
    await assertFails(addDoc(collection(anon(), 'survey'), { rating: 50, createdAt: serverTimestamp() }));
    await assertFails(addDoc(collection(anon(), 'survey'), { rating: 5, createdAt: serverTimestamp(), status: 'done' }));
  });
  test('refused: an account that merely claims the owner\'s email address (unverified), whatever the page shows', { skip }, async () => {
    // The inbox page recognises the owner by a hash of the email; that only decides what the page shows. If the rules
    // identify the owner by email, they must also require a verified email. Set RULES_OWNER_EMAIL to the real address
    // when testing production rules locally; it is never committed.
    await seed('feedback/a', { message: 'm', createdAt: new Date() }); await seed('survey/b', { rating: 4, createdAt: new Date() });
    const email = process.env.RULES_OWNER_EMAIL || 'owner@example.com';
    const pretender = gp.authenticatedContext('pretender', { email, email_verified: false }).firestore();
    await assertFails(getDocs(collection(pretender, 'feedback')));
    await assertFails(getDoc(doc(pretender, 'feedback/a')));
    await assertFails(getDocs(collection(pretender, 'survey')));
    await assertFails(deleteDoc(doc(pretender, 'feedback/a')));
  });
});

describe('geoproof-a2db0: visit counters', () => {
  // GeoProof auth.js:116 (visitors) and login.html:174 (users), calculo-visits.js:41, games-firebase.js:26, uil-firebase.js:25
  const FIELDS = ['visitors', 'users', 'calculoVisits', 'gamesVisits', 'uilVisits'];
  test('works: each lab adds one to its own counter, on a new and on an existing document, and anyone can read them (calculo-total.js:33)', { skip }, async () => {
    await assertSucceeds(setDoc(doc(anon(), 'stats/site'), { uilVisits: increment(1) }, { merge: true }));   // creates the document
    for (const f of FIELDS) {
      await assertSucceeds(setDoc(doc(anon(), 'stats/site'), { [f]: increment(1) }, { merge: true }));
      await assertSucceeds(setDoc(doc(as('student'), 'stats/site'), { [f]: increment(1) }, { merge: true }));
    }
    const s = await assertSucceeds(getDoc(doc(anon(), 'stats/site')));
    if (s.data().uilVisits !== 3) throw new Error('uilVisits should be 3, got ' + s.data().uilVisits);
  });
  test('refused: jumps, decreases, two counters at once, new fields, overwriting and deleting', { skip }, async () => {
    await seed('stats/site', { visitors: 10, uilVisits: 5 });
    await assertFails(setDoc(doc(anon(), 'stats/site'), { visitors: increment(2) }, { merge: true }));
    await assertFails(setDoc(doc(anon(), 'stats/site'), { visitors: increment(-1) }, { merge: true }));
    await assertFails(setDoc(doc(anon(), 'stats/site'), { visitors: increment(1), uilVisits: increment(1) }, { merge: true }));
    await assertFails(setDoc(doc(anon(), 'stats/site'), { hacked: 1 }, { merge: true }));
    await assertFails(setDoc(doc(anon(), 'stats/site'), { visitors: 0 }));
    await assertFails(deleteDoc(doc(anon(), 'stats/site')));
  });
});

describe('geoproof-a2db0: accounts (users/{uid})', () => {
  test('works: GeoProof, Calculo and UIL Practice save to the signed-in user\'s own document; Settings reads and deletes it', { skip }, async () => {
    const me = as('alice');
    await assertSucceeds(setDoc(doc(me, 'users/alice'), { favorites: ['pythagorean'], quizBestPct: 80, quizStats: { right: 8 }, quizStreak: 3, email: 'alice@example.org' }, { merge: true }));   // geoproof/auth.js:175
    await assertSucceeds(setDoc(doc(me, 'users/alice'), { calculoFavs: ['taylor'], calculoEmail: 'alice@example.org', calculoUpdated: Date.now() }, { merge: true }));   // calculo-auth.js:59
    await assertSucceeds(runTransaction(me, async (tx) => { const r = doc(me, 'users/alice'); await tx.get(r); tx.set(r, { uilSync: { ns: { d: 'packed', dev: { a: 3 }, at: Date.now() } } }, { merge: true }); }));   // uil-sync.js:65
    await assertSucceeds(setDoc(doc(me, 'users/alice'), { uilTeams: { ABC123: { as: 'Alice', joined: Date.now() } } }, { merge: true }));   // uil-sync.js:211
    await assertSucceeds(setDoc(doc(me, 'users/alice'), { uilPrefs: { at: Date.now(), level: 'hs' } }, { merge: true }));   // uil-sync.js:268, settings/account.js:225
    await assertSucceeds(getDoc(doc(me, 'users/alice')));   // settings/account.js:66
    await assertSucceeds(deleteDoc(doc(me, 'users/alice')));   // settings/account.js:194
  });
  test('refused: anyone else\'s account, signed-out access, and fields no client writes', { skip }, async () => {
    await seed('users/alice', { favorites: [] });
    await assertFails(getDoc(doc(as('mallory'), 'users/alice')));
    await assertFails(setDoc(doc(as('mallory'), 'users/alice'), { favorites: ['x'] }, { merge: true }));
    await assertFails(deleteDoc(doc(as('mallory'), 'users/alice')));
    await assertFails(getDoc(doc(anon(), 'users/alice')));
    await assertFails(getDocs(collection(as('mallory'), 'users')));
    await assertFails(setDoc(doc(as('alice'), 'users/alice'), { isAdmin: true }, { merge: true }));
  });
});

describe('geoproof-a2db0: UIL teams, coach and student roles', () => {
  const T = 'uilTeams/TEAM42';
  const makeTeam = (db, coach = 'coach') => runTransaction(db, async (tx) => {   // uil/coach/index.html:686
    const r = doc(db, T); const s = await tx.get(r); if (s.exists()) return;
    tx.set(r, { name: 'Westlake Number Sense', school: 'Westlake HS', coach, coachName: 'Ms. Rivera', created: Date.now(), blocked: [] });
  });
  const row = (o = {}) => ({ name: 'Sam', joined: Date.now(), updated: Date.now(), c: {}, ...o });
  const work = (o = {}) => ({ c: 'rw', key: 'rw-2024-d', id: 'p3', name: 'Sam', ti: 'Prompt 3', tx: 'My essay…', wc: 412, lab: '', q: '', mk: '', sig: 'abc', at: Date.now(), v: 1, ...o });

  test('works: a coach creates a team, lists their teams, sets and clears assignments', { skip }, async () => {
    const coach = as('coach');
    await assertSucceeds(makeTeam(coach));
    await assertSucceeds(getDocs(query(collection(coach, 'uilTeams'), where('coach', '==', 'coach'))));   // coach/index.html:328, settings/account.js:69
    await assertSucceeds(setDoc(doc(coach, T), { asg: { a1: { c: 'ns', due: '2026-12-20' } } }, { merge: true }));   // :578
    await assertSucceeds(setDoc(doc(coach, T), { asg: { a1: deleteField() } }, { merge: true }));   // :590
  });
  test('works: a student joins, shares progress, sends work and takes it back; the coach reads, comments and removes', { skip }, async () => {
    await makeTeam(as('coach'));
    const sam = as('sam');
    await assertSucceeds(getDoc(doc(sam, T)));   // uil-sync.js:204
    await assertSucceeds(setDoc(doc(sam, `${T}/members/sam`), row()));   // uil-sync.js:209
    await assertSucceeds(setDoc(doc(sam, `${T}/members/sam`), row({ c: { ns: { a: 40, r: 31 } }, g: { a1: 0.5 } })));   // uil-sync.js:167
    await assertSucceeds(setDoc(doc(sam, `${T}/members/sam/work/w1`), work()));   // uil-work.js:74
    await assertSucceeds(getDocs(collection(sam, `${T}/members/sam/work`)));   // uil-work.js:52
    const coach = as('coach');
    await assertSucceeds(getDocs(collection(coach, `${T}/members`)));   // coach/index.html:345
    await assertSucceeds(getDocs(collection(coach, `${T}/members/sam/work`)));   // :365
    await assertSucceeds(setDoc(doc(coach, `${T}/members/sam/work/w1`), { fb: { score: 18, note: 'Clear thesis' } }, { merge: true }));   // :495
    await assertSucceeds(setDoc(doc(sam, `${T}/members/sam/work/w2`), work({ v: 2 })));
    await assertSucceeds(deleteDoc(doc(sam, `${T}/members/sam/work/w2`)));   // uil-work.js:78
    await assertSucceeds(deleteDoc(doc(coach, `${T}/members/sam/work/w1`)));   // :504
    await assertSucceeds(setDoc(doc(coach, T), { blocked: arrayUnion('sam') }, { merge: true }));   // :703
    await assertSucceeds(deleteDoc(doc(coach, `${T}/members/sam`)));   // :704
    await assertSucceeds(deleteDoc(doc(coach, T)));   // :728
  });
  test('refused: students acting as coaches or as each other, removed students rejoining, forged teams', { skip }, async () => {
    await makeTeam(as('coach'));
    await seed(`${T}/members/sam`, row()); await seed(`${T}/members/sam/work/w1`, work());
    const eve = as('eve'), sam = as('sam');
    await assertFails(getDocs(collection(eve, 'uilTeams')));                        // no listing of every team
    await assertFails(getDoc(doc(eve, `${T}/members/sam`)));                        // another student's progress
    await assertFails(getDocs(collection(sam, `${T}/members`)));                    // a student cannot list the team
    await assertFails(setDoc(doc(eve, `${T}/members/sam/work/w1`), work({ tx: 'not mine' })));
    await assertFails(setDoc(doc(sam, `${T}/members/sam/work/w1`), { fb: { score: 20 } }, { merge: true }));   // grading yourself
    await assertFails(setDoc(doc(sam, T), { coach: 'sam' }, { merge: true }));
    await assertFails(setDoc(doc(sam, T), { blocked: [] }, { merge: true }));
    await assertFails(deleteDoc(doc(sam, T)));
    await assertFails(setDoc(doc(eve, 'uilTeams/FORGED'), { name: 'x', school: 'y', coach: 'coach', coachName: 'z', created: 1, blocked: [] }));
    await assertFails(setDoc(doc(anon(), `${T}/members/anon`), row()));
    await seed(T, { name: 'n', school: 's', coach: 'coach', coachName: 'c', created: 1, blocked: ['sam'] });
    await assertFails(setDoc(doc(sam, `${T}/members/sam`), row()));                // removed by the coach
    await assertFails(setDoc(doc(sam, `${T}/members/sam/work/w9`), work()));
  });
  test('refused: a member reading another member\'s progress or work', { skip }, async () => {
    await makeTeam(as('coach'));
    await seed(`${T}/members/sam`, row()); await seed(`${T}/members/ann`, row({ name: 'Ann' })); await seed(`${T}/members/ann/work/w1`, work({ name: 'Ann' }));
    const sam = as('sam');
    await assertFails(getDoc(doc(sam, `${T}/members/ann`)));
    await assertFails(getDocs(collection(sam, `${T}/members/ann/work`)));
    await assertFails(getDoc(doc(sam, `${T}/members/ann/work/w1`)));
    await assertFails(setDoc(doc(sam, `${T}/members/ann`), row({ name: 'Ann', c: {} })));
    await assertFails(deleteDoc(doc(sam, `${T}/members/ann`)));
  });
  test('refused: the coach of one team reading or changing another coach\'s team', { skip }, async () => {
    await makeTeam(as('coach'));
    await seed(`${T}/members/sam`, row()); await seed(`${T}/members/sam/work/w1`, work());
    const other = as('otherCoach');
    await assertSucceeds(setDoc(doc(other, 'uilTeams/TEAM77'), { name: 'Rival HS', school: 'Rival', coach: 'otherCoach', coachName: 'Mr. Lee', created: Date.now(), blocked: [] }));   // their own team is fine
    await assertFails(getDocs(query(collection(other, 'uilTeams'), where('coach', '==', 'coach'))));   // someone else's teams
    await assertFails(getDocs(collection(other, `${T}/members`)));
    await assertFails(getDoc(doc(other, `${T}/members/sam`)));
    await assertFails(getDocs(collection(other, `${T}/members/sam/work`)));
    await assertFails(setDoc(doc(other, `${T}/members/sam/work/w1`), { fb: { score: 1 } }, { merge: true }));
    await assertFails(setDoc(doc(other, T), { asg: { x: { c: 'ns' } } }, { merge: true }));
    await assertFails(setDoc(doc(other, T), { blocked: arrayUnion('sam') }, { merge: true }));
    await assertFails(setDoc(doc(other, T), { coach: 'otherCoach' }, { merge: true }));
    await assertFails(deleteDoc(doc(other, `${T}/members/sam`)));
    await assertFails(deleteDoc(doc(other, T)));
  });
});

describe('physica-69f62: accounts and the visit counter', () => {
  test('works: Physica saves favourites and notes to the user\'s own document (physica-app.js:114, 159) and counts a visit (:459)', { skip }, async () => {
    const me = as('alice', ph);
    await assertSucceeds(setDoc(doc(me, 'users/alice'), { favorites: ['projectile'], notes: { projectile: 'try 45°' }, updatedAt: serverTimestamp() }));
    await assertSucceeds(getDoc(doc(me, 'users/alice')));
    await assertSucceeds(setDoc(doc(anon(ph), 'stats/site'), { visits: increment(1) }, { merge: true }));
    await assertSucceeds(setDoc(doc(anon(ph), 'stats/site'), { visits: increment(1) }, { merge: true }));
    await assertSucceeds(getDoc(doc(anon(ph), 'stats/site')));
  });
  test('refused: someone else\'s favourites and notes, and counter tampering', { skip }, async () => {
    await seed('users/alice', { favorites: [] }, ph); await seed('stats/site', { visits: 5 }, ph);
    await assertFails(getDoc(doc(as('mallory', ph), 'users/alice')));
    await assertFails(setDoc(doc(as('mallory', ph), 'users/alice'), { favorites: ['x'], notes: {}, updatedAt: serverTimestamp() }));
    await assertFails(setDoc(doc(anon(ph), 'stats/site'), { visits: increment(10) }, { merge: true }));
    await assertFails(deleteDoc(doc(anon(ph), 'stats/site')));
  });
});
