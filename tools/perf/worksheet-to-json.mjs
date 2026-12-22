// Turn the human review worksheets into data the 4A.0 dashboard can show.
//
// The worksheets are the source of truth and stay readable on their own. This reads them rather than copying
// their contents, so a correction to a worksheet reaches the dashboard by running:
//
//   node tools/perf/worksheet-to-json.mjs
//
// Each worksheet is a run of "## <id> <title>" sections. Under each, a three-column table gives the steps to
// take and what the page should show, and the prose below the table is the working: the derivation that says why
// that is the right answer. The authorization asks for the worksheet and its solutions to be SEPARATE, so a
// reviewer judges the page before seeing the answer. They are split here and the dashboard keeps the working
// behind a disclosure.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

const SOURCES = [
  { milestone: '3C', path: 'docs/m3/3c/07-human-review-worksheet.md' },
  { milestone: '3D', path: 'docs/m3/3d/16-human-review-worksheet.md' },
];

const cells = (line) => line.slice(1, -1).split(/(?<!\\)\|/).map((c) => c.trim());
const isRow = (line) => /^\|.*\|$/.test(line.trim());
const isRule = (line) => /^\|[\s:|-]+\|$/.test(line.trim());

function parse(text, milestone) {
  const lines = text.split('\n');
  const sections = [];
  let current = null;
  let closing = null;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const head = /^##\s+([A-Z]\d)\s+(.+?)\s*$/.exec(line);
    if (head) {
      current = { id: head[1], title: head[2], milestone, steps: [], working: [] };
      sections.push(current);
      continue;
    }
    // A "##" that is not a page section ends the page sections; keep its prose as closing questions.
    if (/^##\s+/.test(line)) {
      current = null;
      closing = { title: line.replace(/^##\s+/, '').trim(), items: [] };
      continue;
    }
    if (current && isRow(line) && !isRule(line)) {
      const c = cells(line.trim());
      if (c[0] === 'Do' || c[0] === '') continue; // the header row
      current.steps.push({ do: c[0], expect: c[1] });
      continue;
    }
    if (current && line.trim() && !isRow(line)) {
      current.working.push(line.replace(/^\s{2}/, ''));
      continue;
    }
    if (closing && /^\d+\.\s/.test(line.trim())) closing.items.push(line.trim().replace(/^\d+\.\s*/, ''));
    else if (closing && closing.items.length && /^\s{3,}\S/.test(line)) {
      closing.items[closing.items.length - 1] += ` ${line.trim()}`;
    }
  }

  for (const s of sections) s.working = s.working.join('\n').trim();
  return { sections, closing };
}

const out = { generated: new Date().toISOString().slice(0, 10), source: {}, pages: [], questions: [] };

for (const src of SOURCES) {
  const text = readFileSync(resolve(root, src.path), 'utf8');
  const { sections, closing } = parse(text, src.milestone);
  out.source[src.milestone] = src.path;
  out.pages.push(...sections);
  if (closing) out.questions.push({ milestone: src.milestone, title: closing.title, items: closing.items });
}

const dest = resolve(root, 'dev/device-test/4a0/worksheet.json');
mkdirSync(dirname(dest), { recursive: true });
writeFileSync(dest, `${JSON.stringify(out, null, 2)}\n`);

const steps = out.pages.reduce((n, p) => n + p.steps.length, 0);
const withWorking = out.pages.filter((p) => p.working).length;
console.log(
  `worksheet: ${out.pages.length} pages, ${steps} steps, ${withWorking} with separate working, `
  + `${out.questions.reduce((n, q) => n + q.items.length, 0)} closing questions -> ${dest.replace(`${root}/`, '')}`,
);
if (!steps) { console.error('no steps parsed: the worksheet format has changed'); process.exit(1); }
