/**
 * Shared native companion resolution.
 *
 * Probes the Rust binary (considered-rs) and reports whether it is present,
 * responsive, and protocol-compatible. Used by both the CLI dispatcher and
 * the doctor diagnostic.
 */
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, delimiter, isAbsolute, resolve as resolvePath } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');

let _capabilityMatrix;
async function loadCapabilityMatrix() {
  if (!_capabilityMatrix) {
    _capabilityMatrix = JSON.parse(await readFile(join(ROOT, 'assets', 'templates', 'engine-capabilities.json'), 'utf8'));
  }
  return _capabilityMatrix;
}

/**
 * Resolve the native companion binary.
 *
 * Returns { binary, reason, protocolVersion } where:
 *   binary: string | null  — the resolved binary path/name, or null if unavailable
 *   reason: string | null  — null on success; one of:
 *     'native_missing'           — binary not found (ENOENT)
 *     'native_probe_failed'      — binary ran but exited non-zero
 *     'native_protocol_incompatible' — binary ran, exit 0, but wrong protocol version
 *   protocolVersion: string — the expected protocol version from the capability matrix
 */
export async function resolveNative() {
  const matrix = await loadCapabilityMatrix();
  // An explicit CONSIDERED_RS_BIN is the user's choice. The bare name is looked up
  // only in absolute PATH folders other than the working directory, so a binary
  // planted in an untrusted checkout is never run (Windows searches cwd first).
  const binary = process.env.CONSIDERED_RS_BIN || findOnPath('considered-rs');
  if (!binary) return { binary: null, reason: 'native_missing', protocolVersion: matrix.protocolVersion };
  return new Promise(resolve => {
    const probe = spawn(binary, ['--protocol-version'], { stdio: ['ignore', 'pipe', 'ignore'] });
    let stdout = '';
    probe.stdout.on('data', chunk => { stdout += chunk; });
    probe.once('error', error => resolve({ binary: null, reason: error.code === 'ENOENT' ? 'native_missing' : 'native_probe_failed', protocolVersion: matrix.protocolVersion }));
    probe.once('exit', code => resolve(code === 0 && stdout.trim() === matrix.protocolVersion
      ? { binary, reason: null, protocolVersion: matrix.protocolVersion }
      : { binary: null, reason: code === 0 ? 'native_protocol_incompatible' : 'native_probe_failed', protocolVersion: matrix.protocolVersion }));
  });
}

/**
 * Build the platform-specific install command for the Rust companion.
 *
 * Returns { target, curl, cargo, path } where curl is null on unknown platforms.
 * Pure function — no I/O.
 */
export function companionInstallCommand(version) {
  const platform = process.platform;
  const arch = process.arch;
  let target = null;
  if (platform === 'darwin' && arch === 'arm64') target = 'aarch64-apple-darwin';
  else if (platform === 'darwin' && arch === 'x64') target = 'x86_64-apple-darwin';
  else if (platform === 'linux' && arch === 'x64') target = 'x86_64-unknown-linux-gnu';
  else if (platform === 'linux' && arch === 'arm64') target = 'aarch64-unknown-linux-gnu';
  else if (platform === 'win32' && arch === 'x64') target = 'x86_64-pc-windows-msvc';

  const cargo = `cargo install --git https://github.com/Simple-Cortex/considered --tag v${version} considered-cli`;

  if (!target) return { target: null, curl: null, cargo, path: null };

  if (platform === 'win32') {
    const curl = `powershell -c "iwr https://github.com/Simple-Cortex/considered/releases/download/v${version}/considered-rs-${target}.zip -OutFile considered-rs.zip; Expand-Archive considered-rs.zip -DestinationPath $HOME\\.considered\\bin -Force"`;
    const pathHint = 'Add %USERPROFILE%\\.considered\\bin to PATH, or set CONSIDERED_RS_BIN to considered-rs.exe.';
    return { target, curl, cargo, path: pathHint };
  }

  const curl = `mkdir -p ~/.local/bin && curl -fsSL https://github.com/Simple-Cortex/considered/releases/download/v${version}/considered-rs-${target}.tar.gz | tar -xz -C ~/.local/bin`;
  const pathHint = 'Make sure ~/.local/bin is on your PATH, or set CONSIDERED_RS_BIN to the binary.';
  return { target, curl, cargo, path: pathHint };
}

/** Absolute path of name in a trusted PATH folder, or null. */
export function findOnPath(name, env = process.env, cwd = process.cwd(), platform = process.platform) {
  const exts = platform === 'win32' ? (env.PATHEXT || '.EXE;.CMD;.BAT').split(';').filter(Boolean) : [''];
  const here = resolvePath(cwd);
  for (const dir of (env.PATH || env.Path || '').split(delimiter)) {
    if (!dir || !isAbsolute(dir) || resolvePath(dir) === here) continue;
    for (const ext of exts) {
      const candidate = join(dir, name + ext);
      try { if (statSync(candidate).isFile()) return candidate; } catch { /* not here */ }
    }
  }
  return null;
}
