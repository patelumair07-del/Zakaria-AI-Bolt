/** Diagnose the local development environment without network access or mutation. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checks = [];
const add = (name, ok, detail, severity = 'required') => checks.push({ name, ok, detail, severity });
const [major, minor] = process.versions.node.split('.').map(Number);
const nodeSupported = (major === 22 && minor >= 12) || major === 24 || major >= 26;
add('Node.js version', nodeSupported, `Detected ${process.versions.node}; supported versions are Node 22.12+ within 22.x, 24.x, or 26+. This matches the locked Vitest 5 engine range.`);
add('Package manifest', fs.existsSync(path.join(root, 'package.json')), 'package.json must exist.');
add('Lockfile', fs.existsSync(path.join(root, 'package-lock.json')), 'package-lock.json must exist; use npm ci to preserve reproducibility.');
const modules = path.join(root, 'node_modules');
add('Dependencies installed', fs.existsSync(path.join(modules, 'vite', 'package.json')) && fs.existsSync(path.join(modules, 'typescript', 'package.json')) && fs.existsSync(path.join(modules, 'vitest', 'package.json')), 'Vite, TypeScript and Vitest are checked without contacting the registry.');
for (const [name, command, args] of [['Git', 'git', ['--version']], ['Docker', 'docker', ['--version']], ['PostgreSQL client', 'psql', ['--version']]]) {
  const result = spawnSync(command, args, { cwd: root, encoding: 'utf8', timeout: 3000 });
  add(name, !result.error && result.status === 0, result.stdout?.trim() || result.stderr?.trim() || 'Not found (optional for offline checks).', 'optional');
}
console.log('Zakaria AI — local environment doctor (read-only; no network calls)\n');
for (const c of checks) console.log(`${c.ok ? 'PASS' : c.severity === 'optional' ? 'INFO' : 'BLOCKED'}  ${c.name}: ${c.detail}`);
const blocked = checks.filter(c => !c.ok && c.severity === 'required');
console.log(`\n${checks.length - blocked.length}/${checks.length} checks available; ${blocked.length} required prerequisite(s) blocked.`);
console.log('This diagnostic does not install packages, alter the lockfile, or contact production services.');
// Doctor is diagnostic, not a release gate; missing prerequisites are reported, not disguised as test failures.
