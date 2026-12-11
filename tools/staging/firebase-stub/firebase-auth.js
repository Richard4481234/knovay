// Staging stand-in for firebase-auth: nobody is signed in, and signing in is switched off on the staging copy.
const off = () => { const e = new Error('Sign-in is switched off on this staging copy (test data only).'); e.code = 'auth/operation-not-allowed'; return Promise.reject(e); };
export const browserLocalPersistence = { type: 'LOCAL' };
export const browserSessionPersistence = { type: 'SESSION' };
export function getAuth(app) { return { app, currentUser: null, __staging: true }; }
export function onAuthStateChanged(auth, cb) { setTimeout(() => { try { (typeof cb === 'function' ? cb : cb.next)(null); } catch (e) { console.error(e); } }, 0); return () => {}; }
export function setPersistence() { return Promise.resolve(); }
export function signOut() { return Promise.resolve(); }
export const signInWithEmailAndPassword = off, createUserWithEmailAndPassword = off, signInWithPopup = off, signInWithRedirect = off,
  sendPasswordResetEmail = off, reauthenticateWithCredential = off, reauthenticateWithPopup = off, deleteUser = off;
export function getAdditionalUserInfo() { return null; }
export class GoogleAuthProvider { addScope() { return this; } setCustomParameters() { return this; } }
export const EmailAuthProvider = { credential: (email) => ({ providerId: 'password', email }) };
