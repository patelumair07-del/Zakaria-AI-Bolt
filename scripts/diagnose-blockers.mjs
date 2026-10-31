/** Collect safe, non-secret environment diagnostics to help unblock local/CI verification. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const includeNetwork = process.argv.includes('--network');
const writeReport = process.argv.includes('--write');
const lines = [];
const add = (label, value) => lines.push(`${label}: ${value}`);
const run = (command, args, timeout = 2500) => spawnSync(command, args, {
  cwd: root, encoding: 'utf8', timeout, maxBuffer: 1024 * 1024,
  env: { ...process.env },
});

add('Report', 'Zakaria AI environment diagnostics; intentionally excludes environment variables, credentials, and full filesystem paths');
add('Timestamp UTC', new Date().toISOString());
add('Platform', `${process.platform} ${process.arch}`);
add('Node.js', process.version);
add('npm version', (() => { const r = run(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['--version'], 4000); return r.status === 0 ? r.stdout.trim() : 'unavailable'; })());
add('Memory total GiB', (os.totalmem() / 1024 ** 3).toFixed(1));
add('Free memory GiB', (os.freemem() / 1024 ** 3).toFixed(1));
add('Project manifest', fs.existsSync(path.join(root, 'package.json')) ? 'present' : 'MISSING');
add('Lockfile', fs.existsSync(path.join(root, 'package-lock.json')) ? 'present' : 'MISSING');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
add('Declared Node engine', pkg.engines?.node ?? 'not declared');
add('Dependency versions (declared)', Object.entries({ ...pkg.dependencies, ...pkg.devDependencies }).map(([name, version]) => `${name}@${version}`).join(', '));
for (const [name, entry] of [['typescript','bin/tsc'],['vite','bin/vite.js'],['vitest','vitest.mjs'],['react','package.json']]) {
  add(`Dependency entrypoint ${name}`, fs.existsSync(path.join(root, 'node_modules', name, entry)) ? 'present' : 'missing');
}
for (const [label, command, args] of [
  ['Git', 'git', ['--version']], ['Chromium', 'chromium', ['--version']], ['Docker', 'docker', ['--version']], ['PostgreSQL client', 'psql', ['--version']],
]) {
  const r = run(command, args);
  add(label, r.status === 0 ? (r.stdout || r.stderr).trim().split('\n')[0] : 'not available');
}
const cache = run(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['cache', 'ls'], 4000);
add('npm cache', cache.status === 0 && cache.stdout.trim() ? 'contains entries' : 'empty or unavailable');
if (includeNetwork) {
  const ping = run(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['ping', '--fetch-timeout=5000', '--fetch-retries=0', '--loglevel=error'], 6500);
  const networkDetails = `${ping.stdout ?? ''}\n${ping.stderr ?? ''}\n${ping.error?.message ?? ''}`;
  const networkCode = networkDetails.match(/\b(EAI_AGAIN|ENOTFOUND|ENETUNREACH|ECONNREFUSED|ECONNRESET|ETIMEDOUT|CERT_AUTHORITY_INVALID|SELF_SIGNED_CERT)\b/i)?.[1]?.toUpperCase();
  add('npm registry reachability', ping.status === 0 ? 'reachable' : `FAILED (exit ${ping.status ?? 'unknown'}${networkCode ? `, ${networkCode}` : ''}); inspect the installer log for details`);
} else {
  add('npm registry reachability', 'not tested; pass --network to perform a bounded npm ping');
}
add('Current verification state', 'Diagnostics do not run or imply a passing typecheck, test suite, build, database test, or deployment.');
const report = `${lines.join('\n')}\n`;
process.stdout.write(report);
if (writeReport) {
  const outDir = path.join(root, 'artifacts');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'zakaria-diagnostics.txt');
  fs.writeFileSync(outPath, report, { mode: 0o600 });
  console.log('Wrote artifacts/zakaria-diagnostics.txt');
}
