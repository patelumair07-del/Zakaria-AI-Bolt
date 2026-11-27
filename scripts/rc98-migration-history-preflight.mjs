import { readFile, readdir } from "node:fs/promises";
import { basename, join, resolve } from "node:path";

const MIGRATION_FILE = /^(\d{14})_([a-z0-9_]+)\.sql$/;

function parseMigrationFile(filename) {
  const match = MIGRATION_FILE.exec(basename(filename));
  return match ? { version: match[1], name: match[2], filename: basename(filename) } : null;
}

function indexMigrations(entries, label) {
  const byVersion = new Map();
  const byName = new Map();
  const invalid = [];
  for (const entry of entries) {
    if (!entry || !/^\d{14}$/.test(entry.version) || !/^[a-z0-9_]+$/.test(entry.name)) {
      invalid.push(entry);
      continue;
    }
    if (byVersion.has(entry.version)) throw new Error(`Duplicate ${label} migration version: ${entry.version}`);
    byVersion.set(entry.version, entry);
    const list = byName.get(entry.name) ?? [];
    list.push(entry);
    byName.set(entry.name, list);
  }
  return { byVersion, byName, invalid };
}

/**
 * Pure, read-only comparison. It never edits files or connects to a database.
 * "Recoverable by name" is deliberately not treated as an exact migration match.
 */
export function auditMigrationHistory({ remoteMigrations, activeFiles, archiveFiles = [] }) {
  if (!Array.isArray(remoteMigrations) || !Array.isArray(activeFiles) || !Array.isArray(archiveFiles)) {
    throw new TypeError("remoteMigrations, activeFiles and archiveFiles must be arrays");
  }
  const parsedActive = activeFiles.map(parseMigrationFile);
  const parsedArchive = archiveFiles.map(parseMigrationFile);
  const invalidActiveFiles = activeFiles.filter((_, index) => !parsedActive[index]);
  const invalidArchiveFiles = archiveFiles.filter((_, index) => !parsedArchive[index]);
  const active = indexMigrations(parsedActive.filter(Boolean), "active");
  const archived = indexMigrations(parsedArchive.filter(Boolean), "archive");
  const remote = indexMigrations(remoteMigrations, "remote");
  const exactMatches = [];
  const exactArchiveMatches = [];
  const recoverableByName = [];
  const unresolvedRemote = [];
  const versionConflicts = [];
  for (const item of remoteMigrations) {
    const exact = active.byVersion.get(item.version);
    const exactArchived = archived.byVersion.get(item.version);
    if (exact && exact.name === item.name) {
      exactMatches.push(item);
      continue;
    }
    if (exactArchived && exactArchived.name === item.name) {
      exactArchiveMatches.push(item);
      continue;
    }
    if (exact && exact.name !== item.name) {
      versionConflicts.push({ remote: item, local: exact });
      continue;
    }
    if (exactArchived && exactArchived.name !== item.name) {
      versionConflicts.push({ remote: item, archive: exactArchived });
      continue;
    }
    const candidateMap = new Map();
    for (const candidate of [...(archived.byName.get(item.name) ?? []), ...(active.byName.get(item.name) ?? [])]) {
      candidateMap.set(candidate.filename, {
        candidate,
        source: active.byName.get(item.name)?.some(x => x.filename === candidate.filename) ? "active" : "archive",
      });
    }
    const candidates = [...candidateMap.values()];
    if (candidates.length === 1) recoverableByName.push({ remote: item, ...candidates[0] });
    else unresolvedRemote.push({ ...item, reason: candidates.length > 1 ? "multiple-name-candidates" : "no-source-candidate" });
  }
  const remoteVersions = new Set(remoteMigrations.map(x => x.version));
  const remoteNames = new Set(remoteMigrations.map(x => x.name));
  const maxRemoteVersion = remoteMigrations.reduce((max, item) => item.version > max ? item.version : max, "00000000000000");
  const localOnly = [...active.byVersion.values()].filter(x => !remoteVersions.has(x.version) && !remoteNames.has(x.name));
  const pendingLocalMigrations = localOnly.filter(x => x.version > maxRemoteVersion);
  const unexpectedLocalOnly = localOnly.filter(x => x.version <= maxRemoteVersion);
  const activeNameConflicts = remoteMigrations.flatMap(item => {
    const candidates = active.byName.get(item.name) ?? [];
    return candidates.filter(candidate => candidate.version !== item.version).map(candidate => ({ remote: item, active: candidate }));
  });
  const archivedUnmatched = [...archived.byVersion.values()].filter(x => !remoteMigrations.some(r => r.name === x.name));
  const blocked = remote.invalid.length > 0 || active.invalid.length > 0 || archived.invalid.length > 0 ||
    invalidActiveFiles.length > 0 || invalidArchiveFiles.length > 0 || unresolvedRemote.length > 0 ||
    versionConflicts.length > 0 || exactArchiveMatches.length > 0 || recoverableByName.length > 0 ||
    activeNameConflicts.length > 0 || unexpectedLocalOnly.length > 0;
  return {
    status: blocked ? "BLOCKED" : pendingLocalMigrations.length > 0 ? "RECONCILED_WITH_PENDING" : "RECONCILED",
    counts: {
      remote: remoteMigrations.length,
      exactMatches: exactMatches.length,
      exactArchiveMatches: exactArchiveMatches.length,
      recoverableByNameOnly: recoverableByName.length,
      unresolvedRemote: unresolvedRemote.length,
      versionConflicts: versionConflicts.length,
      activeNameConflicts: activeNameConflicts.length,
      activeLocalOnly: localOnly.length,
      pendingLocalMigrations: pendingLocalMigrations.length,
      unexpectedLocalOnly: unexpectedLocalOnly.length,
      archivedUnmatched: archivedUnmatched.length,
    },
    exactMatches,
    exactArchiveMatches,
    recoverableByName,
    unresolvedRemote,
    versionConflicts,
    activeNameConflicts,
    activeLocalOnly: localOnly,
    pendingLocalMigrations,
    unexpectedLocalOnly,
    archivedUnmatched,
    invalidEntries: [
      ...remote.invalid,
      ...active.invalid,
      ...archived.invalid,
      ...invalidActiveFiles.map(filename => ({ source: "active", filename })),
      ...invalidArchiveFiles.map(filename => ({ source: "archive", filename })),
    ],
    safety: "Read-only audit only. No SQL is generated, repaired, applied or reverted.",
  };
}

async function main() {
  const args = process.argv.slice(2);
  const manifestFlag = args.indexOf("--remote-json");
  const activeFlag = args.indexOf("--active-dir");
  const archiveFlag = args.indexOf("--archive-dir");
  if (manifestFlag < 0 || !args[manifestFlag + 1]) {
    console.error("Usage: node scripts/rc98-migration-history-preflight.mjs --remote-json <path> [--active-dir supabase/migrations] [--archive-dir docs/migration-recovery/source-candidates]");
    process.exitCode = 2;
    return;
  }
  const manifest = JSON.parse(await readFile(resolve(args[manifestFlag + 1]), "utf8"));
  const readSqlFiles = async (dir) => (await readdir(resolve(dir))).filter(x => x.endsWith(".sql"));
  const activeDir = activeFlag >= 0 ? args[activeFlag + 1] : "supabase/migrations";
  const archiveDir = archiveFlag >= 0 ? args[archiveFlag + 1] : "docs/migration-recovery/source-candidates";
  const result = auditMigrationHistory({
    remoteMigrations: manifest.migrations,
    activeFiles: await readSqlFiles(activeDir),
    archiveFiles: await readSqlFiles(archiveDir).catch(() => []),
  });
  console.log(JSON.stringify(result, null, 2));
  if (result.status === "BLOCKED") process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) {
  await main();
}
