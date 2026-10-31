/** Fail-closed source origin and integrity checks for the reviewed npm lockfile. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export function auditLockfile(pkg, lock) {
  const problems = [];
  if (lock.lockfileVersion !== 3) problems.push('unexpected lockfile format');
  if (lock.name !== pkg.name || !lock.packages?.['']) problems.push('package identity mismatch');
  const rootPkg = lock.packages?.[''] ?? {};
  for (const kind of ['dependencies', 'devDependencies']) {
    if (JSON.stringify(rootPkg[kind] ?? {}) !== JSON.stringify(pkg[kind] ?? {})) problems.push(`root ${kind} mismatch`);
  }
  const entries = Object.entries(lock.packages ?? {});
  if (entries.length < 2) problems.push('incomplete lockfile');
  let resolvedCount = 0;
  for (const [name, record] of entries) {
    if (!name) continue;
    if (record.resolved) {
      resolvedCount++;
      try {
        const url = new URL(record.resolved);
        if (url.protocol !== 'https:' || url.hostname !== 'registry.npmjs.org' || url.username || url.password) {
          problems.push(`unreviewed dependency origin: ${name}`);
        }
      } catch { problems.push(`invalid dependency URL: ${name}`); }
      if (!/^sha512-[a-zA-Z0-9+/]+={0,2}$/.test(record.integrity ?? '')) {
        problems.push(`missing or invalid package integrity: ${name}`);
      }
    }
  }
  if (resolvedCount === 0) problems.push('no resolved packages');
  return { ok: problems.length === 0, problems, entries: entries.length, resolvedCount };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const read = name => JSON.parse(fs.readFileSync(path.join(root, name), 'utf8'));
  const result = auditLockfile(read('package.json'), read('package-lock.json'));
  if (!result.ok) {
    for (const p of result.problems.slice(0, 12)) console.error(`BLOCKED: ${p}`);
    process.exitCode = 2;
  } else console.log(`PASS: ${result.resolvedCount} integrity-pinned tarballs, ${result.entries} lockfile package entries, trusted official npm origin; root dependency versions match.`);
}
