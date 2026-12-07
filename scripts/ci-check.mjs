#!/usr/bin/env node
/**
 * considered ci-check — GitHub Action CI for design records.
 *
 * Checks C1 (jobs-record), C2 (job-trace), C3 (review-gate) on a .considered folder.
 *
 * Usage:
 *   node scripts/ci-check.mjs [--root <dir>] [--mode fail|warn] [--format text|json] [--help]
 *
 * Exit: mode fail → 1 if any fail item, else 0. mode warn → always 0.
 * Zero dependencies. Node >= 20.
 */
import { readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { resolve, relative, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { evaluateGate, normalizeReview } from './lib/rules.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = join(HERE, '..');

const USAGE = `considered ci-check — design records CI

Usage:
  node scripts/ci-check.mjs [options]

Options:
  --root <dir>         project root (default: cwd)
  --mode fail|warn     exit behaviour (default: fail)
  --format text|json   output format (default: text)
  -h, --help           show this help
`;

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) { console.log(USAGE); process.exit(0); }

function getArg(name, fallback) {
  const idx = args.indexOf(name);
  if (idx === -1 || idx + 1 >= args.length) return fallback;
  return args[idx + 1];
}

const root = resolve(getArg('--root', process.cwd()));
const mode = getArg('--mode', 'fail');
const format = getArg('--format', 'text');

if (mode !== 'fail' && mode !== 'warn') { console.error(`ci-check: unknown mode "${mode}"`); process.exit(2); }
if (format !== 'text' && format !== 'json') { console.error(`ci-check: unknown format "${format}"`); process.exit(2); }

/* ---------- helpers ---------- */

async function fileExists(p) { try { await stat(p); return true; } catch { return false; } }

async function findFiles(dir, name) {
  const results = [];
  let entries;
  try { entries = await readdir(dir, { withFileTypes: true }); } catch { return results; }
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) results.push(...await findFiles(full, name));
    else if (entry.name === name) results.push(full);
  }
  return results;
}

function relPath(p) { return relative(root, p); }

/* ---------- C1: jobs-record ---------- */

async function checkJobsRecord(consideredDir) {
  const items = [];
  const frames = await findFiles(consideredDir, 'FRAME.md');
  if (!frames.length) return { items, jobsPath: null };

  const jobsPath = join(consideredDir, 'JOBS.md');
  if (!await fileExists(jobsPath)) {
    items.push({
      check: 'jobs-record', status: 'fail',
      message: 'FRAME.md exists but JOBS.md is missing.',
      fix: 'Run the Considered jobs stage before frame; with no research it interviews the owner.'
    });
    return { items, jobsPath: null };
  }

  const result = spawnSync(process.execPath, [
    join(SKILL_ROOT, 'scripts', 'jobs.mjs'), 'lint', jobsPath, '--json'
  ], { encoding: 'utf8', cwd: SKILL_ROOT });

  if (result.status !== 0) {
    items.push({
      check: 'jobs-record', status: 'fail',
      message: `jobs lint failed (exit ${result.status}).`,
      fix: 'Edit .considered/JOBS.md to resolve lint errors; see references/jobs.md.'
    });
    return { items, jobsPath };
  }

  let lintOutput;
  try { lintOutput = JSON.parse(result.stdout); }
  catch { return { items, jobsPath }; }

  for (const lead of (lintOutput.leads || [])) {
    const isFail = lead.severity === 'S1' || lead.severity === 'S2';
    items.push({
      check: 'jobs-record',
      status: isFail ? 'fail' : 'warn',
      message: `${lead.rule}: ${lead.message}`,
      fix: `Edit .considered/JOBS.md to resolve ${lead.rule}; see references/jobs.md.`
    });
  }

  return { items, jobsPath };
}

/* ---------- C2: job-trace ---------- */

async function checkJobTrace(consideredDir, jobsPath) {
  const items = [];
  const frames = await findFiles(consideredDir, 'FRAME.md');
  if (!frames.length) return items;

  let jobsText = '';
  if (jobsPath && await fileExists(jobsPath)) jobsText = await readFile(jobsPath, 'utf8');

  for (const framePath of frames) {
    const content = await readFile(framePath, 'utf8');
    const rp = relPath(framePath);
    const lines = content.split('\n');

    let traceStart = -1;
    for (let i = 0; i < lines.length; i++) {
      if (/^##\s+Job trace/i.test(lines[i])) { traceStart = i; break; }
    }
    if (traceStart < 0) continue;

    let traceEnd = lines.length;
    for (let i = traceStart + 1; i < lines.length; i++) {
      if (/^##\s/.test(lines[i])) { traceEnd = i; break; }
    }

    const traceText = lines.slice(traceStart, traceEnd).join('\n');

    if (/Job trace:\s*none\s*\(JOB-13\)/i.test(traceText)) {
      items.push({ check: 'job-trace', status: 'warn', message: `${rp}: no job record (JOB-13)`, fix: 'Run the Considered jobs stage to create a job record.' });
      continue;
    }

    const tokens = new Set();
    for (const m of traceText.matchAll(/\b(J\d+)\b/g)) tokens.add(m[1]);
    for (const m of traceText.matchAll(/\b(O\d+)\b/g)) tokens.add(m[1]);
    tokens.delete('J#'); tokens.delete('O#');

    if (!tokens.size) {
      items.push({ check: 'job-trace', status: 'fail', message: `${rp}: job trace cites no job`, fix: 'Add J# and O# references to the Job trace section.' });
      continue;
    }

    if (!jobsText) {
      for (const id of tokens) items.push({ check: 'job-trace', status: 'fail', message: `${rp} cites ${id}, which is not in JOBS.md`, fix: 'Edit .considered/JOBS.md to resolve missing ids; see references/jobs.md.' });
      continue;
    }

    for (const id of tokens) {
      const wordRe = new RegExp(`\\b${id}\\b`);
      if (!wordRe.test(jobsText)) {
        items.push({ check: 'job-trace', status: 'fail', message: `${rp} cites ${id}, which is not in JOBS.md`, fix: 'Edit .considered/JOBS.md to resolve missing ids; see references/jobs.md.' });
        continue;
      }
      // Check if the job is retired by finding its section and scanning for status.
      const jobsLines = jobsText.split('\n');
      const headingRe = new RegExp(`^##\\s+Main job \\(${id}\\)\\s*$`, 'i');
      const headingIdx = jobsLines.findIndex(l => headingRe.test(l));
      if (headingIdx >= 0) {
        for (let j = headingIdx + 1; j < jobsLines.length; j++) {
          if (/^##\s/.test(jobsLines[j])) break;
          if (/status:.*retired/i.test(jobsLines[j])) {
            items.push({ check: 'job-trace', status: 'warn', message: `${rp} cites retired ${id}`, fix: `Update ${rp} to reference an active job, or restore ${id} in JOBS.md.` });
            break;
          }
        }
      }
    }
  }

  return items;
}

/* ---------- C3: review-gate ---------- */

async function checkReviewGate(consideredDir) {
  const items = [];
  const reviews = await findFiles(consideredDir, 'REVIEW.json');

  for (const reviewPath of reviews) {
    const rp = relPath(reviewPath);
    let review;
    try { review = JSON.parse(await readFile(reviewPath, 'utf8')); }
    catch (error) {
      items.push({ check: 'review-gate', status: 'fail', message: `${rp}: cannot parse REVIEW.json`, fix: 'Fix the JSON syntax and re-run critique.' });
      continue;
    }

    const normalizedReview = normalizeReview(review);
    const reviewFindings = Array.isArray(review.findings) ? review.findings : [];

    try {
      const result = evaluateGate({ findings: reviewFindings, review: normalizedReview, requireReview: true });
      if (result.outcome !== 'SHIP') {
        items.push({
          check: 'review-gate', status: 'fail',
          message: `${rp}: review is below the ship gate (${result.reasons.join('; ')})`,
          fix: 'Fix the findings and re-run critique.'
        });
      }
    } catch (error) {
      items.push({ check: 'review-gate', status: 'fail', message: `${rp}: gate evaluation failed: ${error.message}`, fix: 'Fix the findings and re-run critique.' });
    }
  }

  return items;
}

/* ---------- main ---------- */

const consideredDir = join(root, '.considered');
const allItems = [];

if (!await fileExists(consideredDir)) {
  allItems.push({
    check: 'jobs-record', status: 'warn',
    message: 'No .considered folder: this repo has no Considered design records yet.',
    fix: null
  });
} else {
  const { items: c1Items, jobsPath } = await checkJobsRecord(consideredDir);
  allItems.push(...c1Items);
  allItems.push(...await checkJobTrace(consideredDir, jobsPath));
  allItems.push(...await checkReviewGate(consideredDir));
}

const hasFail = allItems.some(i => i.status === 'fail');
const ok = !hasFail;

/* ---------- output ---------- */

if (format === 'json') {
  const out = {
    schema: 'considered.ci-check/1',
    ok,
    mode,
    items: allItems.map(i => ({ check: i.check, status: i.status, message: i.message, fix: i.fix }))
  };
  process.stdout.write(JSON.stringify(out, null, 2) + '\n');
} else {
  const failCount = allItems.filter(i => i.status === 'fail').length;
  const warnCount = allItems.filter(i => i.status === 'warn').length;

  for (const item of allItems) {
    if (item.status === 'fail') console.log(`FAIL ${item.check} ${item.message}`);
    else if (item.status === 'warn') console.log(`WARN ${item.check} ${item.message}`);
    if (item.fix) console.log(`  → ${item.fix}`);
  }

  if (ok) console.log('All checks passed.');
  else console.log(`${failCount} failure(s), ${warnCount} warning(s).`);
}

/* ---------- GitHub step summary ---------- */

// Messages quote repository files a pull request can change; escape them so they cannot
// start a workflow command or break the summary table (same encoding as the Actions toolkit).
const escData = v => String(v ?? '').replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
const escProp = v => escData(v).replace(/:/g, '%3A').replace(/,/g, '%2C');
const cell = v => String(v ?? '').replace(/\r?\n/g, ' ').replace(/\|/g, '\\|');

if (process.env.GITHUB_STEP_SUMMARY) {
  const lines = ['## Considered design records', ''];
  lines.push('| Status | Check | Problem | How to fix |');
  lines.push('| --- | --- | --- | --- |');
  for (const item of allItems) {
    const status = item.status === 'fail' ? 'FAIL' : 'WARN';
    lines.push(`| ${status} | ${cell(item.check)} | ${cell(item.message)} | ${cell(item.fix)} |`);
  }
  lines.push('');
  if (ok) lines.push('All checks passed.');
  lines.push('');
  try { await writeFile(process.env.GITHUB_STEP_SUMMARY, lines.join('\n'), { flag: 'a' }); } catch { /* best effort */ }
}

/* ---------- GitHub annotations ---------- */

for (const item of allItems) {
  if (item.status === 'fail' && mode === 'fail') {
    console.error(`::error title=${escProp(`Considered ${item.check}`)}::${escData(item.message)}`);
  } else if (item.status === 'warn' || (item.status === 'fail' && mode === 'warn')) {
    console.error(`::warning title=${escProp(`Considered ${item.check}`)}::${escData(item.message)}`);
  }
}

/* ---------- exit ---------- */

if (mode === 'fail' && hasFail) process.exit(1);
process.exit(0);
