#!/usr/bin/env node
/** Tests for scripts/doctor.mjs — run with: node --test tests/doctor.test.mjs */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { companionInstallCommand } from '../scripts/lib/native.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const DOCTOR = join(HERE, '..', 'scripts', 'doctor.mjs');

function run(args = [], env = {}) {
  try {
    const out = execFileSync('node', [DOCTOR, ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, ...env }
    });
    return { code: 0, stdout: out, stderr: '' };
  } catch (e) {
    return { code: e.status, stdout: e.stdout || '', stderr: e.stderr || '' };
  }
}

function makeTmp() {
  return mkdtempSync(join(tmpdir(), 'doctor-test-'));
}

function clean(dir) {
  rmSync(dir, { recursive: true, force: true });
}

// Suppress the once-per-day companion notice in tests.
const QUIET = { CONSIDERED_QUIET_NATIVE: '1' };

describe('doctor JSON schema', () => {
  it('produces valid JSON with the expected schema shape', () => {
    const dir = makeTmp();
    try {
      const result = run(['--format', 'json', '--root', dir], QUIET);
      assert.equal(result.code, 0, `expected exit 0, got ${result.code}: ${result.stdout}`);
      const doc = JSON.parse(result.stdout);
      assert.equal(doc.schema, 'considered.doctor/1');
      assert.equal(typeof doc.ok, 'boolean');
      assert.equal(typeof doc.version, 'string');
      assert.ok(Array.isArray(doc.checks));
      for (const c of doc.checks) {
        assert.ok(typeof c.id === 'string');
        assert.ok(['required', 'recommended', 'optional'].includes(c.level));
        assert.ok(['pass', 'warn', 'fail', 'skip'].includes(c.status));
        assert.ok(typeof c.detail === 'string');
        assert.ok(c.fix === null || typeof c.fix === 'string');
      }
      const ids = doc.checks.map(c => c.id);
      for (const expected of ['node', 'skill', 'companion', 'playwright', 'product', 'jobs', 'ci']) {
        assert.ok(ids.includes(expected), `missing check id: ${expected}`);
      }
    } finally { clean(dir); }
  });
});

describe('doctor jobs check', () => {
  it('exits 1 when JOBS.md is missing but a FRAME.md exists (required)', () => {
    const dir = makeTmp();
    try {
      mkdirSync(join(dir, '.considered', 'frame-a'), { recursive: true });
      writeFileSync(join(dir, '.considered', 'frame-a', 'FRAME.md'), '# frame');
      const result = run(['--format', 'json', '--root', dir], QUIET);
      assert.equal(result.code, 1, `expected exit 1 for missing JOBS.md with FRAME.md`);
      const doc = JSON.parse(result.stdout);
      const jobs = doc.checks.find(c => c.id === 'jobs');
      assert.equal(jobs.level, 'required');
      assert.equal(jobs.status, 'fail');
    } finally { clean(dir); }
  });

  it('exits 0 with only recommendations (no FRAME.md, no JOBS.md)', () => {
    const dir = makeTmp();
    try {
      const result = run(['--format', 'json', '--root', dir], QUIET);
      assert.equal(result.code, 0, `expected exit 0 with only recommendations`);
      const doc = JSON.parse(result.stdout);
      const jobs = doc.checks.find(c => c.id === 'jobs');
      assert.equal(jobs.level, 'recommended');
      assert.equal(jobs.status, 'warn');
    } finally { clean(dir); }
  });

  it('warns when revisit date is in the past', () => {
    const dir = makeTmp();
    try {
      mkdirSync(join(dir, '.considered'), { recursive: true });
      writeFileSync(join(dir, '.considered', 'JOBS.md'), [
        'record: evidenced',
        'Revisit by: 2020-01-01',
        ''
      ].join('\n'));
      const result = run(['--format', 'json', '--root', dir], QUIET);
      const doc = JSON.parse(result.stdout);
      const jobs = doc.checks.find(c => c.id === 'jobs');
      assert.equal(jobs.status, 'warn');
      assert.match(jobs.detail, /revisit due 2020-01-01/);
      assert.match(jobs.fix, /Re-run the jobs stage/);
    } finally { clean(dir); }
  });

  it('parses record state from JOBS.md', () => {
    const dir = makeTmp();
    try {
      mkdirSync(join(dir, '.considered'), { recursive: true });
      writeFileSync(join(dir, '.considered', 'JOBS.md'), 'record: evidenced\n');
      const result = run(['--format', 'json', '--root', dir], QUIET);
      const doc = JSON.parse(result.stdout);
      const jobs = doc.checks.find(c => c.id === 'jobs');
      assert.equal(jobs.status, 'pass');
      assert.match(jobs.detail, /record: evidenced/);
    } finally { clean(dir); }
  });

  it('warns when record state line is missing', () => {
    const dir = makeTmp();
    try {
      mkdirSync(join(dir, '.considered'), { recursive: true });
      writeFileSync(join(dir, '.considered', 'JOBS.md'), '# just a heading\n');
      const result = run(['--format', 'json', '--root', dir], QUIET);
      const doc = JSON.parse(result.stdout);
      const jobs = doc.checks.find(c => c.id === 'jobs');
      assert.equal(jobs.status, 'warn');
      assert.match(jobs.detail, /record state missing/);
    } finally { clean(dir); }
  });
});

describe('doctor companion check', () => {
  it('warns when CONSIDERED_RS_BIN points to a nonexistent binary', () => {
    const dir = makeTmp();
    try {
      const result = run(['--format', 'json', '--root', dir], {
        ...QUIET,
        CONSIDERED_RS_BIN: '/nonexistent'
      });
      const doc = JSON.parse(result.stdout);
      const companion = doc.checks.find(c => c.id === 'companion');
      assert.equal(companion.level, 'recommended');
      assert.equal(companion.status, 'warn');
      assert.ok(companion.fix, 'companion fix should be non-null');
    } finally { clean(dir); }
  });
});

describe('native companion notice', () => {
  const BIN = join(HERE, '..', 'bin', 'considered.mjs');
  // Keep the directory containing the node binary on PATH so the child can
  // spawn node; the empty dir ensures 'considered-rs' is ENOENT.
  const nodeDir = dirname(process.execPath);

  function runBin(args, envOverrides = {}) {
    const env = { ...process.env, ...envOverrides };
    // Delete CONSIDERED_RS_BIN and CONSIDERED_QUIET_NATIVE unless explicitly set
    if (!('CONSIDERED_RS_BIN' in envOverrides)) delete env.CONSIDERED_RS_BIN;
    if (!('CONSIDERED_QUIET_NATIVE' in envOverrides)) delete env.CONSIDERED_QUIET_NATIVE;
    const result = spawnSync(process.execPath, [BIN, ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      env
    });
    return {
      code: result.status ?? 1,
      stdout: result.stdout || '',
      stderr: result.stderr || ''
    };
  }

  it('notice fires once then suppresses for eligible commands', () => {
    const emptyPath = mkdtempSync(join(tmpdir(), 'notice-path-'));
    const sharedTmp = mkdtempSync(join(tmpdir(), 'notice-tmp-'));
    const envBase = { PATH: `${emptyPath}:${nodeDir}`, TMPDIR: sharedTmp, TEMP: sharedTmp, TMP: sharedTmp };

    const first = runBin(['validate', '--root', join(HERE, '..')], envBase);
    assert.match(first.stderr, /Running without the Rust companion/, 'first run should show notice');

    const second = runBin(['validate', '--root', join(HERE, '..')], envBase);
    assert.doesNotMatch(second.stderr, /Running without the Rust companion/, 'second run should NOT show notice');
  });

  it('CONSIDERED_QUIET_NATIVE=1 suppresses the notice', () => {
    const emptyPath = mkdtempSync(join(tmpdir(), 'notice-path-'));
    const sharedTmp = mkdtempSync(join(tmpdir(), 'notice-tmp-'));
    const envBase = { PATH: `${emptyPath}:${nodeDir}`, TMPDIR: sharedTmp, TEMP: sharedTmp, TMP: sharedTmp, CONSIDERED_QUIET_NATIVE: '1' };

    const result = runBin(['validate', '--root', join(HERE, '..')], envBase);
    assert.doesNotMatch(result.stderr, /Running without the Rust companion/);
  });

  it('non-eligible command never prints the notice', () => {
    const emptyPath = mkdtempSync(join(tmpdir(), 'notice-path-'));
    const sharedTmp = mkdtempSync(join(tmpdir(), 'notice-tmp-'));
    const envBase = { PATH: `${emptyPath}:${nodeDir}`, TMPDIR: sharedTmp, TEMP: sharedTmp, TMP: sharedTmp };

    // 'render' is not native-eligible (nativeDelegation: false) → reason is 'native_not_selected'
    const result = runBin(['render'], envBase);
    assert.doesNotMatch(result.stderr, /Running without the Rust companion/);
  });
});

describe('companionInstallCommand', () => {
  it('returns correct target and curl for darwin arm64', () => {
    const origPlatform = Object.getOwnPropertyDescriptor(process, 'platform');
    const origArch = Object.getOwnPropertyDescriptor(process, 'arch');
    try {
      Object.defineProperty(process, 'platform', { value: 'darwin', configurable: true });
      Object.defineProperty(process, 'arch', { value: 'arm64', configurable: true });
      const cmd = companionInstallCommand('1.2.3');
      assert.equal(cmd.target, 'aarch64-apple-darwin');
      assert.match(cmd.curl, /mkdir -p ~\/.local\/bin && curl/);
      assert.match(cmd.curl, /aarch64-apple-darwin\.tar\.gz/);
      assert.match(cmd.curl, /tar -xz -C ~\/.local\/bin/);
      assert.match(cmd.cargo, /cargo install.*v1\.2\.3/);
      assert.match(cmd.path, /~\/.local\/bin.*PATH/);
    } finally {
      Object.defineProperty(process, 'platform', origPlatform);
      Object.defineProperty(process, 'arch', origArch);
    }
  });

  it('returns correct target for darwin x64', () => {
    const origPlatform = Object.getOwnPropertyDescriptor(process, 'platform');
    const origArch = Object.getOwnPropertyDescriptor(process, 'arch');
    try {
      Object.defineProperty(process, 'platform', { value: 'darwin', configurable: true });
      Object.defineProperty(process, 'arch', { value: 'x64', configurable: true });
      const cmd = companionInstallCommand('0.9.1');
      assert.equal(cmd.target, 'x86_64-apple-darwin');
      assert.match(cmd.curl, /x86_64-apple-darwin\.tar\.gz/);
    } finally {
      Object.defineProperty(process, 'platform', origPlatform);
      Object.defineProperty(process, 'arch', origArch);
    }
  });

  it('returns correct target for linux x64', () => {
    const origPlatform = Object.getOwnPropertyDescriptor(process, 'platform');
    const origArch = Object.getOwnPropertyDescriptor(process, 'arch');
    try {
      Object.defineProperty(process, 'platform', { value: 'linux', configurable: true });
      Object.defineProperty(process, 'arch', { value: 'x64', configurable: true });
      const cmd = companionInstallCommand('0.9.1');
      assert.equal(cmd.target, 'x86_64-unknown-linux-gnu');
      assert.match(cmd.curl, /x86_64-unknown-linux-gnu\.tar\.gz/);
    } finally {
      Object.defineProperty(process, 'platform', origPlatform);
      Object.defineProperty(process, 'arch', origArch);
    }
  });

  it('returns correct target for linux arm64', () => {
    const origPlatform = Object.getOwnPropertyDescriptor(process, 'platform');
    const origArch = Object.getOwnPropertyDescriptor(process, 'arch');
    try {
      Object.defineProperty(process, 'platform', { value: 'linux', configurable: true });
      Object.defineProperty(process, 'arch', { value: 'arm64', configurable: true });
      const cmd = companionInstallCommand('0.9.1');
      assert.equal(cmd.target, 'aarch64-unknown-linux-gnu');
      assert.match(cmd.curl, /aarch64-unknown-linux-gnu\.tar\.gz/);
    } finally {
      Object.defineProperty(process, 'platform', origPlatform);
      Object.defineProperty(process, 'arch', origArch);
    }
  });

  it('returns correct target and powershell command for win32 x64', () => {
    const origPlatform = Object.getOwnPropertyDescriptor(process, 'platform');
    const origArch = Object.getOwnPropertyDescriptor(process, 'arch');
    try {
      Object.defineProperty(process, 'platform', { value: 'win32', configurable: true });
      Object.defineProperty(process, 'arch', { value: 'x64', configurable: true });
      const cmd = companionInstallCommand('0.9.1');
      assert.equal(cmd.target, 'x86_64-pc-windows-msvc');
      assert.match(cmd.curl, /powershell/);
      assert.match(cmd.curl, /x86_64-pc-windows-msvc\.zip/);
      assert.match(cmd.curl, /-DestinationPath/);
      assert.match(cmd.curl, /-Force/);
      assert.match(cmd.cargo, /cargo install/);
      assert.match(cmd.path, /%USERPROFILE%/);
    } finally {
      Object.defineProperty(process, 'platform', origPlatform);
      Object.defineProperty(process, 'arch', origArch);
    }
  });

  it('returns null curl and null path for unknown platform', () => {
    const origPlatform = Object.getOwnPropertyDescriptor(process, 'platform');
    const origArch = Object.getOwnPropertyDescriptor(process, 'arch');
    try {
      Object.defineProperty(process, 'platform', { value: 'freebsd', configurable: true });
      Object.defineProperty(process, 'arch', { value: 'x64', configurable: true });
      const cmd = companionInstallCommand('0.9.1');
      assert.equal(cmd.target, null);
      assert.equal(cmd.curl, null);
      assert.equal(cmd.path, null);
      assert.match(cmd.cargo, /cargo install/);
    } finally {
      Object.defineProperty(process, 'platform', origPlatform);
      Object.defineProperty(process, 'arch', origArch);
    }
  });
});

it('findOnPath never returns a binary from the working directory', async () => {
  const { findOnPath } = await import('../scripts/lib/native.mjs');
  const { mkdtempSync, writeFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join: j, delimiter: d } = await import('node:path');
  const repo = mkdtempSync(j(tmpdir(), 'considered-planted-'));
  const trusted = mkdtempSync(j(tmpdir(), 'considered-trusted-'));
  writeFileSync(j(repo, 'considered-rs'), '');
  writeFileSync(j(repo, 'considered-rs.EXE'), '');
  for (const platform of ['linux', 'win32']) {
    const env = { PATH: ['.', '', repo].join(d), PATHEXT: '.EXE' };
    assert.equal(findOnPath('considered-rs', env, repo, platform), null, `${platform}: planted binary must be ignored`);
  }
  writeFileSync(j(trusted, 'considered-rs'), '');
  assert.equal(findOnPath('considered-rs', { PATH: [repo, trusted].join(d) }, repo, 'linux'), j(trusted, 'considered-rs'));
});
