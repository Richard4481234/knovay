// Test double for https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js (used only by tests/e2e/feedback.spec.mjs).
const apps = {};
export function initializeApp(config, name) { const a = { name, options: config }; apps[name] = a; (window.__fsCalls ||= []).push({ fn: 'initializeApp', name, projectId: config.projectId }); return a; }
export function getApp(name) { if (!apps[name]) throw new Error('no app'); return apps[name]; }
