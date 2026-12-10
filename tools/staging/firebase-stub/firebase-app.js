// Staging stand-in for the Firebase JS SDK (firebase-app). The staging build points every
// https://www.gstatic.com/firebasejs/<version>/ import here, so a staging copy can never read from or write to the
// production Firebase projects. Writes are kept in this browser as test data (sessionStorage "kv:test-submissions").
const apps = new Map();
export const SDK_VERSION = 'staging-stub';
export function initializeApp(options = {}, name = '[DEFAULT]') { const app = { name, options: { ...options }, automaticDataCollectionEnabled: false, __staging: true }; apps.set(name, app); return app; }
export function getApp(name = '[DEFAULT]') { if (!apps.has(name)) { const e = new Error(`No Firebase App '${name}' has been created`); e.code = 'app/no-app'; throw e; } return apps.get(name); }
export function getApps() { return [...apps.values()]; }
export function deleteApp(app) { apps.delete(app.name); return Promise.resolve(); }
export function registerVersion() {}
