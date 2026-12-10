// Security-rules tests for firebase/firestore.rules.proposed, run against the Firestore emulator only:
//   npx -y firebase-tools@13 emulators:exec --config firebase/firebase.json --only firestore --project demo-knovay \
//     "node --test 'tests/rules/*.test.mjs'"
// (CI does this in .github/workflows/ci.yml.) They never touch the production project: the "demo-" project id
// makes the emulator refuse any connection to real Google servers. The OWNER_UID placeholder in the rules is
// replaced here with a test UID.
import test, { before, after, beforeEach } from 'node:test';
import fs from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, addDoc, getDoc, getDocs, updateDoc, deleteDoc, collection, serverTimestamp, increment, deleteField } from 'firebase/firestore';

const HOST = process.env.FIRESTORE_EMULATOR_HOST;
const skip = !HOST && 'set FIRESTORE_EMULATOR_HOST (run through firebase emulators:exec)';
const OWNER = 'test-owner-uid';
let env;
before(async () => {
  if (skip) return;
  const [host, port] = HOST.split(':');
  const rules = fs.readFileSync(new URL('../../firebase/firestore.rules.proposed', import.meta.url), 'utf8').replace(/OWNER_UID/g, OWNER);
  env = await initializeTestEnvironment({ projectId: 'demo-knovay', firestore: { host, port: +port, rules } });
});
after(async () => { if (env) await env.cleanup(); });
beforeEach(async () => { if (env) await env.clearFirestore(); });

const anon = () => env.unauthenticatedContext().firestore();
const owner = () => env.authenticatedContext(OWNER).firestore();
const stranger = () => env.authenticatedContext('someone-else').firestore();
const report = (o = {}) => ({ message: 'The slider label overlaps', email: '', site: 'Knovay', page: 'https://knovay.com/', ua: 'test', createdAt: serverTimestamp(), ...o });
const rating = (o = {}) => ({ rating: 4, message: '', email: '', ua: 'test', createdAt: serverTimestamp(), ...o });
async function seed(path, data) { await env.withSecurityRulesDisabled(async (c) => setDoc(doc(c.firestore(), path), data)); }

test('anyone can send a well-formed issue report, exactly as the sites write it', { skip }, async () => {
  await assertSucceeds(addDoc(collection(anon(), 'feedback'), report()));
  await assertSucceeds(addDoc(collection(anon(), 'feedback'), report({ site: 'GeoProof', email: 'student@example.org' })));
  await assertSucceeds(addDoc(collection(anon(), 'feedback'), report({ isTest: true })));
});

test('malformed or oversized reports are refused', { skip }, async () => {
  await assertFails(addDoc(collection(anon(), 'feedback'), report({ message: '' })));
  await assertFails(addDoc(collection(anon(), 'feedback'), report({ message: 'x'.repeat(5001) })));
  await assertFails(addDoc(collection(anon(), 'feedback'), report({ email: 'e'.repeat(255) })));
  await assertFails(addDoc(collection(anon(), 'feedback'), report({ page: 'p'.repeat(2001) })));
  await assertFails(addDoc(collection(anon(), 'feedback'), report({ extra: 'field' })));
  await assertFails(addDoc(collection(anon(), 'feedback'), report({ status: 'done' })));
  await assertFails(addDoc(collection(anon(), 'feedback'), report({ createdAt: new Date(0) })));   // client clocks are not trusted
  await assertFails(addDoc(collection(anon(), 'feedback'), report({ isTest: false })));
});

test('reports are private: only the owner can read, mark or delete them', { skip }, async () => {
  await seed('feedback/r1', { message: 'm', createdAt: new Date() });
  await assertFails(getDoc(doc(anon(), 'feedback/r1')));
  await assertFails(getDocs(collection(stranger(), 'feedback')));
  await assertFails(updateDoc(doc(stranger(), 'feedback/r1'), { status: 'done' }));
  await assertFails(deleteDoc(doc(anon(), 'feedback/r1')));
  await assertSucceeds(getDocs(collection(owner(), 'feedback')));
  await assertSucceeds(updateDoc(doc(owner(), 'feedback/r1'), { status: 'done', statusAt: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(owner(), 'feedback/r1'), { status: deleteField(), statusAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(owner(), 'feedback/r1'), { message: 'rewritten' }));
  await assertSucceeds(deleteDoc(doc(owner(), 'feedback/r1')));
});

test('home-page ratings: 1 to 5 only, private to the owner', { skip }, async () => {
  await assertSucceeds(addDoc(collection(anon(), 'survey'), rating()));
  for (const r of [0, 6, 2.5, '5']) await assertFails(addDoc(collection(anon(), 'survey'), rating({ rating: r })));
  await assertFails(addDoc(collection(anon(), 'survey'), rating({ message: 'x'.repeat(5001) })));
  await assertFails(addDoc(collection(anon(), 'survey'), rating({ name: 'extra' })));
  await seed('survey/s1', { rating: 3, createdAt: new Date() });
  await assertFails(getDocs(collection(anon(), 'survey')));
  await assertSucceeds(getDocs(collection(owner(), 'survey')));
});

test('the visit counter can be read by anyone and only ever goes up by one', { skip }, async () => {
  await assertSucceeds(setDoc(doc(anon(), 'stats/site'), { visits: increment(1) }, { merge: true }));   // first visit creates it
  await assertSucceeds(setDoc(doc(anon(), 'stats/site'), { visits: increment(1) }, { merge: true }));
  await assertSucceeds(getDoc(doc(anon(), 'stats/site')));
  await assertFails(setDoc(doc(anon(), 'stats/site'), { visits: increment(1000) }, { merge: true }));
  await assertFails(setDoc(doc(anon(), 'stats/site'), { visits: 0 }));
  await assertFails(setDoc(doc(anon(), 'stats/site'), { visits: increment(1), note: 'x' }, { merge: true }));
  await assertFails(deleteDoc(doc(anon(), 'stats/site')));
});
