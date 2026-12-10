// Scan the files of a repository for credentials that must never be published. No dependencies, so it runs the
// same way in all five repositories (CI checks each one out and runs this from the knovay checkout).
//
//   node tools/scan-secrets.mjs [DIR ...]       default: this repository
//
// Firebase *web* config keys (AIza…) are deliberately allowed: they identify a project to the browser SDK and are
// public by design; Firestore security rules protect the data. Everything below is never public by design.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RULES = [
  ['private key block', /-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED |PGP )?PRIVATE KEY(?: BLOCK)?-----/],
  ['Google service-account key', /"type"\s*:\s*"service_account"[\s\S]{0,400}"private_key"/],
  ['GitHub token', /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,}\b|\bgithub_pat_[A-Za-z0-9_]{60,}\b/],
  ['AWS access key', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ['Slack token', /\bxox[abposr]-[A-Za-z0-9-]{10,}\b/],
  ['Stripe secret key', /\b[rs]k_live_[A-Za-z0-9]{20,}\b/],
  ['OpenAI / Anthropic API key', /\bsk-(?:ant-)?[A-Za-z0-9_-]{32,}\b/],
  ['Google OAuth client secret', /\bGOCSPX-[A-Za-z0-9_-]{20,}\b/],
  ['npm token', /\bnpm_[A-Za-z0-9]{36}\b/],
  ['password assignment', /\b(?:password|passwd|secret)\s*[:=]\s*["'][^"'\s]{8,}["']/i],
];
const SKIP_DIRS = new Set(['.git', 'node_modules', '.cache', 'test-results', 'playwright-report', '__screenshots__']);
const TEXT = /\.(?:html?|m?js|cjs|json|css|md|txt|ya?ml|xml|svg|webmanifest|sh|py|rules|proposed|env|cfg|ini|toml)$/i;

export function scanText(text) {
  const hits = [];
  for (const [name, re] of RULES) {
    const m = re.exec(text);
    if (m) {
      // tests and docs may describe the patterns; a line marked "scan-secrets: allow" is skipped
      const line = text.slice(text.lastIndexOf('\n', m.index) + 1, text.indexOf('\n', m.index) === -1 ? undefined : text.indexOf('\n', m.index));
      if (!/scan-secrets:\s*allow/.test(line)) hits.push({ name, at: text.slice(0, m.index).split('\n').length });
    }
  }
  return hits;
}

function* files(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* files(p);
    else if (TEXT.test(e.name) || e.name.startsWith('.env')) yield p;
  }
}

function main(dirs) {
  let n = 0, bad = 0;
  for (const dir of dirs) for (const f of files(dir)) {
    const st = fs.statSync(f);
    if (st.size > 5e6) continue;
    n++;
    for (const h of scanText(fs.readFileSync(f, 'utf8'))) { bad++; console.error(`${path.relative(process.cwd(), f)}:${h.at}: possible ${h.name}`); }
  }
  console.log(`${n} files scanned, ${bad} possible secret(s)`);
  process.exit(bad ? 1 : 0);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  main(args.length ? args : [path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')]);
}
