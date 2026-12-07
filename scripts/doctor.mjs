#!/usr/bin/env node
/**
 * considered doctor — environment diagnostic.
 *
 * Checks Node version, skill version, Rust companion, Playwright,
 * product/jobs state, and CI wiring. Prints a human-readable or
 * JSON report.
 *
 * Usage:
 *   node scripts/doctor.mjs [--root <dir>] [--format text|json] [--check-updates] [--help|-h]
 */
import { readFile, stat, readdir, access } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { resolveNative, companionInstallCommand } from './lib/native.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = join(HERE, '..');

function usage(stream = process.stdout) {
  stream.write(`considered doctor — environment diagnostic

Usage:
  node scripts/doctor.mjs [options]

Options:
  --root <dir>         project root to inspect (default: cwd)
  --format text|json   output format (default: text)
  --check-updates      check GitHub for a newer skill version
  -h, --help           show this help

Exit code 1 if any required check fails, else 0.
`);
}

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) { usage(); process.exit(0); }

function getArg(name, fallback) {
  const idx = args.indexOf(name);
  if (idx === -1 || idx + 1 >= args.length) return fallback;
  return args[idx + 1];
}

const root = resolve(getArg('--root', process.cwd()));
const format = getArg('--format', 'text');
const checkUpdates = args.includes('--check-updates');

if (format !== 'text' && format !== 'json') {
  console.error(`considered doctor: unknown format "${format}"`);
  process.exit(2);
}

const pkg = JSON.parse(await readFile(join(SKILL_ROOT, 'package.json'), 'utf8'));
const VERSION = pkg.version;

const LEVELS = { required: 'required', recommended: 'recommended', optional: 'optional' };

function statusForLevel(level, pass) {
  if (pass) return 'pass';
  if (level === LEVELS.required) return 'fail';
  if (level === LEVELS.recommended) return 'warn';
  return 'skip';
}

async function fileExists(p) {
  try { await stat(p); return true; } catch { return false; }
}

async function findFilesRecursive(dir, pattern, depth = 0) {
  if (depth > 10) return [];
  const results = [];
  let entries;
  try { entries = await readdir(dir, { withFileTypes: true }); } catch { return results; }
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...await findFilesRecursive(full, pattern, depth + 1));
    } else if (pattern.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

const checks = [];

// 1. node (required)
{
  const major = parseInt(process.versions.node.split('.')[0], 10);
  const pass = major >= 20;
  checks.push({
    id: 'node',
    level: LEVELS.required,
    status: statusForLevel(LEVELS.required, pass),
    detail: `Node ${process.versions.node}`,
    fix: pass ? null : 'Install Node 20 or newer: https://nodejs.org'
  });
}

// 2. skill (required)
{
  let detail = `Considered ${VERSION} at ${SKILL_ROOT}`;
  let status = 'pass';
  let fix = null;
  if (checkUpdates) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const res = await fetch('https://api.github.com/repos/Simple-Cortex/considered/tags', {
        headers: { 'User-Agent': 'considered-doctor' },
        signal: controller.signal
      });
      clearTimeout(timer);
      if (res.ok) {
        const tags = await res.json();
        const versions = tags
          .map(t => t.name)
          .filter(n => /^v\d+\.\d+\.\d+$/.test(n))
          .map(n => n.slice(1));
        if (versions.length) {
          versions.sort((a, b) => {
            const pa = a.split('.').map(Number);
            const pb = b.split('.').map(Number);
            for (let i = 0; i < 3; i++) {
              if (pa[i] !== pb[i]) return pb[i] - pa[i];
            }
            return 0;
          });
          const latest = versions[0];
          const cur = VERSION.split('.').map(Number);
          const lat = latest.split('.').map(Number);
          let newer = false;
          for (let i = 0; i < 3; i++) {
            if (lat[i] > cur[i]) { newer = true; break; }
            if (lat[i] < cur[i]) break;
          }
          if (newer) {
            status = 'warn';
            detail += ` (latest v${latest})`;
            fix = 'Update the skill: npx skills @latest update considered';
          }
        }
      } else {
        detail += ' (update check failed)';
      }
    } catch {
      detail += ' (update check failed)';
    }
  }
  checks.push({ id: 'skill', level: LEVELS.required, status, detail, fix });
}

// 3. companion (recommended)
{
  const native = await resolveNative();
  const pass = native.reason === null;
  let detail;
  let fix = null;
  if (pass) {
    detail = `considered-rs protocol ${native.protocolVersion}`;
  } else {
    const reasonMap = {
      native_missing: 'not found (Node fallback in use: same results, slower)',
      native_probe_failed: 'probe failed (Node fallback in use: same results, slower)',
      native_protocol_incompatible: `protocol incompatible (Node fallback in use: same results, slower)`
    };
    detail = reasonMap[native.reason] || native.reason;
    const cmd = companionInstallCommand(VERSION);
    const lines = [];
    if (cmd.curl) lines.push(cmd.curl);
    if (cmd.path) lines.push(cmd.path);
    lines.push(`Or build it: ${cmd.cargo}`);
    fix = lines.join('\n');
  }
  checks.push({ id: 'companion', level: LEVELS.recommended, status: statusForLevel(LEVELS.recommended, pass), detail, fix });
}

// 4. playwright (optional)
{
  const envSet = !!process.env.CONSIDERED_PLAYWRIGHT;
  let moduleResolves = false;
  if (!envSet) {
    try {
      const req = createRequire(join(root, 'package.json'));
      req.resolve('playwright');
      moduleResolves = true;
    } catch { /* not found */ }
  }
  const pass = envSet || moduleResolves;
  checks.push({
    id: 'playwright',
    level: LEVELS.optional,
    status: statusForLevel(LEVELS.optional, pass),
    detail: pass ? 'available' : 'only needed for screenshot capture',
    fix: null
  });
}

// 5. product (recommended)
{
  const productPath = join(root, '.considered', 'PRODUCT.md');
  const pass = await fileExists(productPath);
  checks.push({
    id: 'product',
    level: LEVELS.recommended,
    status: statusForLevel(LEVELS.recommended, pass),
    detail: pass ? 'PRODUCT.md found' : 'PRODUCT.md not found',
    fix: pass ? null : 'Ask your agent to run the Considered init stage (it writes .considered/PRODUCT.md).'
  });
}

// 6. jobs (required if FRAME.md exists, else recommended)
{
  const consideredDir = join(root, '.considered');
  const frameFiles = await findFilesRecursive(consideredDir, /FRAME\.md$/);
  const hasFrames = frameFiles.length > 0;
  const level = hasFrames ? LEVELS.required : LEVELS.recommended;
  const jobsPath = join(consideredDir, 'JOBS.md');
  const jobsExist = await fileExists(jobsPath);
  let detail;
  let fix = null;
  let pass = jobsExist;

  if (!jobsExist) {
    detail = 'JOBS.md not found';
    fix = 'Ask your agent to run the Considered jobs stage before frame. With no research it interviews you.';
  } else {
    const content = await readFile(jobsPath, 'utf8');
    const recordMatch = content.match(/^record:\s*(\w+)/m);
    if (recordMatch) {
      detail = `record: ${recordMatch[1]}`;
    } else {
      detail = 'record state missing';
      pass = false;
    }
    const revisitMatch = content.match(/^Revisit by:\s*(\d{4}-\d{2}-\d{2})/m);
    if (revisitMatch) {
      const revisitDate = revisitMatch[1];
      const today = new Date().toISOString().slice(0, 10);
      if (revisitDate < today) {
        pass = false;
        detail += ` (revisit due ${revisitDate})`;
        fix = 'Re-run the jobs stage to revisit the job record.';
      }
    }
  }

  checks.push({ id: 'jobs', level, status: statusForLevel(level, pass), detail, fix });
}

// 7. ci (recommended)
{
  const workflowsDir = join(root, '.github', 'workflows');
  let found = false;
  try {
    const entries = await readdir(workflowsDir);
    for (const entry of entries) {
      if (!/\.ya?ml$/.test(entry)) continue;
      const content = await readFile(join(workflowsDir, entry), 'utf8');
      if (content.includes('Simple-Cortex/considered')) { found = true; break; }
    }
  } catch { /* no workflows dir */ }
  checks.push({
    id: 'ci',
    level: LEVELS.recommended,
    status: statusForLevel(LEVELS.recommended, found),
    detail: found ? 'CI check found' : 'no CI check for considered',
    fix: found ? null : `Add the CI check: mkdir -p .github/workflows && cp ${SKILL_ROOT}/assets/templates/considered-ci.yml .github/workflows/considered.yml`
  });
}

// Output
const ok = !checks.some(c => c.status === 'fail');

if (format === 'json') {
  const out = {
    schema: 'considered.doctor/1',
    ok,
    version: VERSION,
    checks: checks.map(c => ({ id: c.id, level: c.level, status: c.status, detail: c.detail, fix: c.fix }))
  };
  process.stdout.write(JSON.stringify(out, null, 2) + '\n');
} else {
  const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
  const marks = { pass: '✓', warn: '!', fail: '✗', skip: '-' };
  const colors = useColor ? { pass: '\x1b[32m', warn: '\x1b[33m', fail: '\x1b[31m', skip: '\x1b[90m', reset: '\x1b[0m' } : { pass: '', warn: '', fail: '', skip: '', reset: '' };

  for (const c of checks) {
    const mark = marks[c.status];
    const color = colors[c.status];
    process.stdout.write(`${color}${mark}${colors.reset} ${c.id}  ${c.detail}\n`);
    if (c.fix) {
      for (const line of c.fix.split('\n')) {
        process.stdout.write(`    → ${line}\n`);
      }
    }
  }

  const failedRequired = checks.filter(c => c.status === 'fail');
  const warnings = checks.filter(c => c.status === 'warn');
  process.stdout.write('\n');
  if (failedRequired.length) {
    process.stdout.write(`${failedRequired.length} required check(s) failed.\n`);
  } else {
    process.stdout.write('All required checks passed.\n');
  }
  if (warnings.length) {
    process.stdout.write(`${warnings.length} recommendation(s).\n`);
  }
}

process.exit(ok ? 0 : 1);
