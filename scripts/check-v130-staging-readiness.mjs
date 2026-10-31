/**
 * Zakaria AI v130: read-only, secret-free technical readiness report.
 * Local file presence is NEVER represented as evidence of a live provider,
 * real database, operator approval, or production deployment.
 */
import { readFile, stat, mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DEFAULT_ROOT = fileURLToPath(new URL('../', import.meta.url));
export const CHECK_IDS = Object.freeze([
  'source_tree', 'package_lock', 'locked_dependencies', 'production_bundle',
  'migration_sources', 'edge_chat_source', 'edge_account_source',
  'static_preview', 'static_worker', 'https_staging_config',
  'live_db_test_evidence', 'live_auth_test_evidence', 'live_provider_evidence',
  'reviewed_religious_content', 'privacy_retention_approval',
]);
const LOCAL_CHECKS = Object.freeze(new Set([
  'source_tree', 'package_lock', 'locked_dependencies', 'production_bundle',
  'migration_sources', 'edge_chat_source', 'edge_account_source',
  'static_preview', 'static_worker',
]));
export const REMOTE_EVIDENCE_IDS = Object.freeze(CHECK_IDS.filter(id => !LOCAL_CHECKS.has(id) && id !== 'https_staging_config'));

export function validateStagingOrigin(value) {
  // Validation is deliberately stricter than URL.parse. Never display values.
  if (typeof value !== 'string' || !value || value.trim() !== value || value.length > 2048) return false;
  try {
    const u = new URL(value);
    if (u.protocol !== 'https:' || u.username || u.password || u.search || u.hash || u.port || u.pathname !== '/') return false;
    if (!u.hostname || u.hostname === 'localhost' || u.hostname.endsWith('.localhost') || u.hostname.endsWith('.local') || u.hostname.startsWith('[') || /^\d+(?:\.\d+){3}$/.test(u.hostname)) return false;
    return true;
  } catch { return false; }
}
export function createReport(snapshot, now = new Date().toISOString()) {
  // Snapshot is a boolean-only capability map. Do not take env values or user
  // tokens as arguments to this function or place them in any report output.
  const checks = CHECK_IDS.map(id => ({
    id,
    status: REMOTE_EVIDENCE_IDS.includes(id) ? 'unverified' : snapshot[id] === true ? 'present_unverified' : 'blocked',
    kind: LOCAL_CHECKS.has(id) ? 'local_artifact' : id === 'https_staging_config' ? 'configuration_presence' : 'external_review_or_live_evidence',
  }));
  const technicalBlockers = checks.filter(c => c.status === 'blocked').map(c => c.id);
  return {
    schema: 'zakaria-v130-readiness-1',
    generated_utc: now,
    source_version: 'v130',
    description: 'Read-only local readiness inventory. Not a launch certificate.',
    checks,
    technical_blockers: technicalBlockers,
    total_checks: checks.length,
    local_artifact_present_count: checks.filter(c => c.kind === 'local_artifact' && c.status === 'present_unverified').length,
    external_live_evidence: 'not_verified',
    npm_install: snapshot.locked_dependencies ? 'dependencies_detected_only' : 'not_verified_or_missing',
    compiled_react: snapshot.production_bundle ? 'files_detected_not_audited' : 'not_verified',
    production_launch_approved: false,
  };
}
async function exists(path) { try { return (await stat(path)).isFile(); } catch { return false; } }
async function hasDir(path) { try { return (await stat(path)).isDirectory(); } catch { return false; } }
async function isBundle(root) {
  if (!await exists(join(root,'dist/index.html'))) return false;
  try {
    const html = await readFile(join(root,'dist/index.html'),'utf8');
    // This is strictly artifact presence, not actual execution/provenance.
    return html.includes('id="root"') && /\/assets\/[^"']+\.js/.test(html);
  } catch { return false; }
}
export async function inspectRepository(root=DEFAULT_ROOT, stagingUrl=undefined) {
  const source_tree = await exists(join(root,'src/App.tsx')) && await exists(join(root,'src/features/chat/use-zakaria-chat.ts'));
  const package_lock = await exists(join(root,'package-lock.json')) && await exists(join(root,'package.json'));
  const locked_dependencies = await hasDir(join(root,'node_modules/react')) && await hasDir(join(root,'node_modules/vite')) && await hasDir(join(root,'node_modules/vitest'));
  const production_bundle = await isBundle(root);
  const migration_sources = await exists(join(root,'supabase/migrations/20261029220000_add_shared_account_deletion_attempt_limit.sql'));
  const edge_chat_source = await exists(join(root,'supabase/functions/zakaria-ai-chat/index.ts'));
  const edge_account_source = await exists(join(root,'supabase/functions/zakaria-account-delete/index.ts'));
  const static_preview = await exists(join(root,'installable-website/index.html'));
  const static_worker = await exists(join(root,'installable-website/sw.js'));
  const https_staging_config = validateStagingOrigin(stagingUrl);
  return {source_tree, package_lock, locked_dependencies, production_bundle, migration_sources, edge_chat_source, edge_account_source, static_preview, static_worker, https_staging_config};
}
export async function main(argv=process.argv.slice(2)) {
  const isReportOnly = argv.length === 1 && argv[0] === '--report-only';
  if (argv.length && !isReportOnly) {console.error('Usage: node scripts/check-v130-staging-readiness.mjs [--report-only]'); return 2;}
  const snapshot=await inspectRepository(DEFAULT_ROOT,process.env.ZAKARIA_STAGING_URL);
  const report=createReport(snapshot);
  const out=join(DEFAULT_ROOT,'artifacts','v130-readiness.json');
  await mkdir(join(DEFAULT_ROOT,'artifacts'),{recursive:true});
  await writeFile(out,JSON.stringify(report,null,2)+'\n',{mode:0o600});
  console.log(`Zakaria v130 local readiness: ${report.local_artifact_present_count}/9 local artifacts present (presence only).`);
  console.log(`Blocking missing/unconfigured inputs: ${report.technical_blockers.join(', ') || 'none detected'}.`);
  console.log('Remote DB/Auth/AI, real build execution, private HTTPS deployment, and human review are NOT verified by this report.');
  console.log('Technical inventory saved: artifacts/v130-readiness.json (no values, tokens or hostnames).');
  if (isReportOnly) return 0;
  // Even a complete local tree is not a substitute for real staging evidence.
  if (report.technical_blockers.length || report.external_live_evidence !== 'verified') {
    console.error('BLOCKED: production release approval cannot be inferred from local source files.');return 2;
  }
  return 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().then(code=>{process.exitCode=code}).catch(()=>{console.error('BLOCKED: readiness report failed safely; no credentials were printed.');process.exitCode=2;});
}
