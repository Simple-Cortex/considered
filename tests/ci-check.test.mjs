#!/usr/bin/env node
/** Tests for scripts/ci-check.mjs — run with: node --test tests/ci-check.test.mjs */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, mkdirSync, writeFileSync, readFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const CI_CHECK = join(HERE, '..', 'scripts', 'ci-check.mjs');
const FIXTURES = join(HERE, 'fixtures');
const JOBS_GOOD = join(FIXTURES, 'jobs', 'JOBS.good.md');
const GATE_FIXTURES = join(FIXTURES, 'gate');

function run(args = [], env = {}) {
  const result = spawnSync('node', [CI_CHECK, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, CONSIDERED_QUIET_NATIVE: '1', ...env }
  });
  return { code: result.status ?? 1, stdout: result.stdout || '', stderr: result.stderr || '' };
}

function makeTmp() { return mkdtempSync(join(tmpdir(), 'ci-check-test-')); }
function clean(dir) { rmSync(dir, { recursive: true, force: true }); }

function copyJobsGood(dir) {
  mkdirSync(join(dir, '.considered'), { recursive: true });
  copyFileSync(JOBS_GOOD, join(dir, '.considered', 'JOBS.md'));
}

const REVIEW_SHIP = {
  freshContext: true,
  gate: { decision: 'SHIP', score: 126, dimensions: { D1: 4, D2: 4, D3: 4, D4: 4, D5: 4, D6: 3, D7: 4, D8: 3, D9: 3 } }
};
const REVIEW_REVISE = {
  freshContext: true,
  gate: { decision: 'REVISE', score: 104, dimensions: { D1: 2, D2: 3, D3: 3, D4: 3, D5: 3, D6: 3, D7: 3, D8: 3, D9: 3 } }
};

function frameWithTrace(traceContent) {
  return `# Frame

## Job trace

${traceContent}

## Brief score

Some brief content.
`;
}

describe('ci-check: no .considered folder', () => {
  it('exits 0 with a warn item', () => {
    const dir = makeTmp();
    try {
      const result = run(['--root', dir, '--format', 'json']);
      assert.equal(result.code, 0);
      const doc = JSON.parse(result.stdout);
      assert.equal(doc.ok, true);
      assert.equal(doc.schema, 'considered.ci-check/1');
      assert.equal(doc.items.length, 1);
      assert.equal(doc.items[0].status, 'warn');
      assert.match(doc.items[0].message, /No \.considered folder/);
    } finally { clean(dir); }
  });
});

describe('ci-check C1: FRAME without JOBS', () => {
  it('exits 1 when FRAME.md exists but JOBS.md is missing', () => {
    const dir = makeTmp();
    try {
      mkdirSync(join(dir, '.considered', 'surface-a'), { recursive: true });
      writeFileSync(join(dir, '.considered', 'surface-a', 'FRAME.md'), '# Frame\n');
      const result = run(['--root', dir, '--format', 'json']);
      assert.equal(result.code, 1);
      const doc = JSON.parse(result.stdout);
      assert.equal(doc.ok, false);
      const c1 = doc.items.find(i => i.check === 'jobs-record');
      assert.ok(c1);
      assert.equal(c1.status, 'fail');
      assert.match(c1.message, /JOBS\.md is missing/);
    } finally { clean(dir); }
  });
});

describe('ci-check C2: FRAME citing missing J9', () => {
  it('fails when FRAME cites a job id not in JOBS.md', () => {
    const dir = makeTmp();
    try {
      copyJobsGood(dir);
      mkdirSync(join(dir, '.considered', 'surface-a'), { recursive: true });
      writeFileSync(join(dir, '.considered', 'surface-a', 'FRAME.md'), frameWithTrace(
        '**Performer:** `J1`\n**Outcomes served:** `O1`, `O9`\n'
      ));
      const result = run(['--root', dir, '--format', 'json']);
      assert.equal(result.code, 1);
      const doc = JSON.parse(result.stdout);
      const trace = doc.items.find(i => i.check === 'job-trace' && /O9/.test(i.message));
      assert.ok(trace, 'should have a job-trace item about O9');
      assert.equal(trace.status, 'fail');
      assert.match(trace.message, /cites O9, which is not in JOBS\.md/);
    } finally { clean(dir); }
  });
});

describe('ci-check C2: retired job cited', () => {
  it('warns when FRAME cites a retired job', () => {
    const dir = makeTmp();
    try {
      mkdirSync(join(dir, '.considered'), { recursive: true });
      // JOBS.md with J1 retired
      const jobsRetired = [
        '# Jobs',
        '',
        '## Main job (J1)',
        '',
        '**Statement:** `old job`',
        '**Status:** retired (2026-01-15 superseded)',
        '',
        '## Main job (J2)',
        '',
        '**Statement:** `current job`',
        '**Status:** active',
        ''
      ].join('\n');
      writeFileSync(join(dir, '.considered', 'JOBS.md'), jobsRetired);
      mkdirSync(join(dir, '.considered', 'surface-a'), { recursive: true });
      writeFileSync(join(dir, '.considered', 'surface-a', 'FRAME.md'), frameWithTrace(
        '**Performer:** `J1`\n**Outcomes served:** `O1`\n'
      ));
      const result = run(['--root', dir, '--format', 'json']);
      const doc = JSON.parse(result.stdout);
      const retired = doc.items.find(i => i.check === 'job-trace' && /retired J1/.test(i.message));
      assert.ok(retired, 'should have a retired warning for J1');
      assert.equal(retired.status, 'warn');
    } finally { clean(dir); }
  });
});

describe('ci-check C2: JOB-13 trace', () => {
  it('warns when job trace says none (JOB-13)', () => {
    const dir = makeTmp();
    try {
      copyJobsGood(dir);
      mkdirSync(join(dir, '.considered', 'surface-a'), { recursive: true });
      writeFileSync(join(dir, '.considered', 'surface-a', 'FRAME.md'), frameWithTrace(
        'Job trace: none (JOB-13)\n'
      ));
      const result = run(['--root', dir, '--format', 'json']);
      assert.equal(result.code, 0);
      const doc = JSON.parse(result.stdout);
      const job13 = doc.items.find(i => i.check === 'job-trace' && /JOB-13/.test(i.message));
      assert.ok(job13, 'should have a JOB-13 warning');
      assert.equal(job13.status, 'warn');
    } finally { clean(dir); }
  });
});

describe('ci-check: clean set', () => {
  it('exits 0 with ok true when everything is valid', () => {
    const dir = makeTmp();
    try {
      copyJobsGood(dir);
      mkdirSync(join(dir, '.considered', 'surface-a'), { recursive: true });
      // FRAME citing J1 and O1 which exist in JOBS.good.md
      writeFileSync(join(dir, '.considered', 'surface-a', 'FRAME.md'), frameWithTrace(
        '**Performer:** `J1`\n**Outcomes served:** `O1`\n'
      ));
      // A passing review
      writeFileSync(join(dir, '.considered', 'surface-a', 'REVIEW.json'), JSON.stringify(REVIEW_SHIP));
      const result = run(['--root', dir, '--format', 'json']);
      assert.equal(result.code, 0);
      const doc = JSON.parse(result.stdout);
      assert.equal(doc.ok, true);
      assert.equal(doc.items.length, 0);
    } finally { clean(dir); }
  });
});

describe('ci-check: warn mode never exits 1', () => {
  it('exits 0 even when there are fail items', () => {
    const dir = makeTmp();
    try {
      mkdirSync(join(dir, '.considered', 'surface-a'), { recursive: true });
      writeFileSync(join(dir, '.considered', 'surface-a', 'FRAME.md'), '# Frame\n');
      const result = run(['--root', dir, '--mode', 'warn', '--format', 'json']);
      assert.equal(result.code, 0);
      const doc = JSON.parse(result.stdout);
      assert.equal(doc.mode, 'warn');
      const fails = doc.items.filter(i => i.status === 'fail');
      assert.ok(fails.length > 0, 'should have fail items');
    } finally { clean(dir); }
  });
});

describe('ci-check: GITHUB_STEP_SUMMARY', () => {
  it('writes a markdown table to the step summary file', () => {
    const dir = makeTmp();
    const summaryFile = join(dir, 'step-summary.md');
    try {
      mkdirSync(join(dir, '.considered', 'surface-a'), { recursive: true });
      writeFileSync(join(dir, '.considered', 'surface-a', 'FRAME.md'), '# Frame\n');
      run(['--root', dir], { GITHUB_STEP_SUMMARY: summaryFile });
      const summary = readFileSync(summaryFile, 'utf8');
      assert.match(summary, /## Considered design records/);
      assert.match(summary, /\| Status \| Check \| Problem \| How to fix \|/);
      assert.match(summary, /\| FAIL \|/);
    } finally { clean(dir); }
  });

  it('writes All checks passed when ok', () => {
    const dir = makeTmp();
    const summaryFile = join(dir, 'step-summary-ok.md');
    try {
      const result = run(['--root', dir], { GITHUB_STEP_SUMMARY: summaryFile });
      assert.equal(result.code, 0);
      const summary = readFileSync(summaryFile, 'utf8');
      assert.match(summary, /All checks passed\./);
    } finally { clean(dir); }
  });
});

describe('ci-check C3: failing REVIEW.json', () => {
  it('fails when review is below the ship gate', () => {
    const dir = makeTmp();
    try {
      copyJobsGood(dir);
      mkdirSync(join(dir, '.considered', 'surface-a'), { recursive: true });
      writeFileSync(join(dir, '.considered', 'surface-a', 'FRAME.md'), frameWithTrace(
        '**Performer:** `J1`\n**Outcomes served:** `O1`\n'
      ));
      writeFileSync(join(dir, '.considered', 'surface-a', 'REVIEW.json'), JSON.stringify(REVIEW_REVISE));
      const result = run(['--root', dir, '--format', 'json']);
      assert.equal(result.code, 1);
      const doc = JSON.parse(result.stdout);
      const gate = doc.items.find(i => i.check === 'review-gate');
      assert.ok(gate, 'should have a review-gate item');
      assert.equal(gate.status, 'fail');
      assert.match(gate.message, /below the ship gate/);
      assert.match(gate.fix, /Fix the findings and re-run critique/);
    } finally { clean(dir); }
  });

  it('fails when review has passing score but an S1 finding', () => {
    const dir = makeTmp();
    try {
      copyJobsGood(dir);
      mkdirSync(join(dir, '.considered', 'surface-a'), { recursive: true });
      writeFileSync(join(dir, '.considered', 'surface-a', 'FRAME.md'), frameWithTrace(
        '**Performer:** `J1`\n**Outcomes served:** `O1`\n'
      ));
      const reviewWithS1 = {
        freshContext: true,
        gate: { decision: 'SHIP', score: 126, dimensions: { D1: 4, D2: 4, D3: 4, D4: 4, D5: 4, D6: 3, D7: 4, D8: 3, D9: 3 } },
        findings: [{ id: 'F1', severity: 'S1', rule: 'A11Y-01', confidence: 'high', description: 'critical issue' }]
      };
      writeFileSync(join(dir, '.considered', 'surface-a', 'REVIEW.json'), JSON.stringify(reviewWithS1));
      const result = run(['--root', dir, '--format', 'json']);
      assert.equal(result.code, 1);
      const doc = JSON.parse(result.stdout);
      const gate = doc.items.find(i => i.check === 'review-gate');
      assert.ok(gate, 'should have a review-gate item');
      assert.equal(gate.status, 'fail');
      assert.match(gate.message, /S1/);
    } finally { clean(dir); }
  });

  it('fails on unparsable REVIEW.json', () => {
    const dir = makeTmp();
    try {
      copyJobsGood(dir);
      mkdirSync(join(dir, '.considered', 'surface-a'), { recursive: true });
      writeFileSync(join(dir, '.considered', 'surface-a', 'FRAME.md'), frameWithTrace(
        '**Performer:** `J1`\n**Outcomes served:** `O1`\n'
      ));
      writeFileSync(join(dir, '.considered', 'surface-a', 'REVIEW.json'), '{ not valid json');
      const result = run(['--root', dir, '--format', 'json']);
      assert.equal(result.code, 1);
      const doc = JSON.parse(result.stdout);
      const gate = doc.items.find(i => i.check === 'review-gate');
      assert.ok(gate);
      assert.equal(gate.status, 'fail');
      assert.match(gate.message, /cannot parse/);
    } finally { clean(dir); }
  });
});

describe('ci-check: text output format', () => {
  it('prints FAIL lines and summary for failures', () => {
    const dir = makeTmp();
    try {
      mkdirSync(join(dir, '.considered', 'surface-a'), { recursive: true });
      writeFileSync(join(dir, '.considered', 'surface-a', 'FRAME.md'), '# Frame\n');
      const result = run(['--root', dir]);
      assert.equal(result.code, 1);
      assert.match(result.stdout, /FAIL jobs-record/);
      assert.match(result.stdout, /→/);
      assert.match(result.stdout, /\d+ failure/);
    } finally { clean(dir); }
  });

  it('prints All checks passed for clean set', () => {
    const dir = makeTmp();
    try {
      const result = run(['--root', dir]);
      assert.equal(result.code, 0);
      assert.match(result.stdout, /All checks passed\./);
    } finally { clean(dir); }
  });
});

describe('ci-check: annotations', () => {
  it('emits ::error for fail items in fail mode', () => {
    const dir = makeTmp();
    try {
      mkdirSync(join(dir, '.considered', 'surface-a'), { recursive: true });
      writeFileSync(join(dir, '.considered', 'surface-a', 'FRAME.md'), '# Frame\n');
      const result = run(['--root', dir, '--mode', 'fail']);
      assert.match(result.stderr, /::error title=Considered jobs-record::/);
    } finally { clean(dir); }
  });

  it('emits ::warning for fail items in warn mode', () => {
    const dir = makeTmp();
    try {
      mkdirSync(join(dir, '.considered', 'surface-a'), { recursive: true });
      writeFileSync(join(dir, '.considered', 'surface-a', 'FRAME.md'), '# Frame\n');
      const result = run(['--root', dir, '--mode', 'warn']);
      assert.match(result.stderr, /::warning title=Considered jobs-record::/);
      assert.doesNotMatch(result.stderr, /::error/);
    } finally { clean(dir); }
  });
});

describe('ci-check C2: no tokens in trace', () => {
  it('fails when job trace has no J# or O# tokens', () => {
    const dir = makeTmp();
    try {
      copyJobsGood(dir);
      mkdirSync(join(dir, '.considered', 'surface-a'), { recursive: true });
      writeFileSync(join(dir, '.considered', 'surface-a', 'FRAME.md'), frameWithTrace(
        '**Record:** evidenced\n**Performer:** someone\n'
      ));
      const result = run(['--root', dir, '--format', 'json']);
      assert.equal(result.code, 1);
      const doc = JSON.parse(result.stdout);
      const trace = doc.items.find(i => i.check === 'job-trace' && /cites no job/.test(i.message));
      assert.ok(trace, 'should have a no-job-trace failure');
      assert.equal(trace.status, 'fail');
    } finally { clean(dir); }
  });
});

describe('ci-check: annotation escaping', () => {
  it('escapes newlines so file names cannot start a workflow command', () => {
    const dir = makeTmp();
    try {
      const surface = 'a\n::notice::injected';
      mkdirSync(join(dir, '.considered', surface), { recursive: true });
      writeFileSync(join(dir, '.considered', surface, 'FRAME.md'), frameWithTrace('**Performer:** `J1`\n'));
      const result = run(['--root', dir], { GITHUB_ACTIONS: 'true' });
      assert.equal(result.code, 1);
      const commands = result.stderr.split('\n').filter(l => l.startsWith('::'));
      assert.ok(commands.length > 0, 'should write at least one annotation');
      for (const line of commands) assert.match(line, /^::(error|warning) /);
      assert.ok(!/^::notice::/m.test(result.stderr), 'injected command must not reach its own line');
    } finally { clean(dir); }
  });
});
