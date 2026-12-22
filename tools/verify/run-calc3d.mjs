// Run the same independent checks on Windows and POSIX without a shared /tmp filename.
import { execFileSync } from 'node:child_process';
import { closeSync, mkdtempSync, openSync, rmdirSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = mkdtempSync(join(tmpdir(), 'knovay-calc3d-'));
const data = join(dir, 'calc3d.json');
const script = (name) => fileURLToPath(new URL(name, import.meta.url));
const python = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
try {
  const out = openSync(data, 'wx');
  try {
    execFileSync(process.execPath, [script('calc3d-export.mjs')], { stdio: ['ignore', out, 'inherit'] });
  } finally { closeSync(out); }
  for (const file of ['calc3d_check.py', 'calc3d_planted.py']) {
    execFileSync(python, ['-I', '-B', '-X', 'utf8', script(file), data], { stdio: 'inherit' });
  }
} finally {
  unlinkSync(data);
  rmdirSync(dir);
}
