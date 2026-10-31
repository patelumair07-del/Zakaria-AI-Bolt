/**
 * CI aggregator: a green technical preflight requires three separate jobs.
 * It is NOT launch approval. A skipped job is NOT a pass.
 */
import { appendFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateStagingUrl } from './check-staging-release.mjs';
import { paidStagingApprovalIssues } from './check-paid-staging-approval.mjs';
export function assessTechnicalStagingEvidence(input) {
  const issues = [];
  if (input.event !== 'workflow_dispatch') issues.push('opt-in staging dispatch is required');
  if (!validateStagingUrl(input.url)) issues.push('canonical HTTPS staging target missing');
  issues.push(...paidStagingApprovalIssues({
    approved: input.paidCanaryApproved, expectedProjectRef: input.expectedProjectRef, projectUrl: input.supabaseUrl,
  }));
  for (const key of ['app','migrations','staging']) {
    if (input[key] !== 'success') issues.push(`${key} job not successful`);
  }
  if (!/^[a-f0-9]{40}$/i.test(input.sha || '')) issues.push('tested Git commit SHA missing');
  return issues;
}
const invoked = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invoked) {
  const input = {
    event: process.env.GITHUB_EVENT_NAME,
    sha: process.env.GITHUB_SHA,
    url: process.env.ZAKARIA_STAGING_URL,
    app: process.env.ZAKARIA_CI_APP_RESULT,
    migrations: process.env.ZAKARIA_CI_MIGRATIONS_RESULT,
    staging: process.env.ZAKARIA_CI_STAGING_RESULT,
    paidCanaryApproved: process.env.ZAKARIA_STAGING_PAID_CANARY_APPROVED,
    expectedProjectRef: process.env.ZAKARIA_STAGING_EXPECTED_PROJECT_REF,
    supabaseUrl: process.env.ZAKARIA_STAGING_SUPABASE_URL,
  };
  const errors = assessTechnicalStagingEvidence(input);
  if (errors.length) {
    console.error('BLOCKED: technical staging evidence incomplete: ' + errors.join('; '));
    process.exitCode = 2;
  } else {
    const summary = `### Zakaria AI — technical staging checks passed (NOT launch approval)\n\n- React build, Vitest, browser and dist tests: CI app job passed\n- Disposable PostgreSQL migrations/RLS: CI migrations job passed\n- HTTPS deployed site, revision match, browser, CORS and provider canary: CI staging job passed\n- Revision: \`${input.sha}\`\n- Live Supabase account deletion and scholarly/community approval: **not established**
- Paid canary: explicitly approved for this run and restricted to expected project ref (not proof of disposable deployment)\n`;
    console.log('PASS: three required jobs succeeded for a single opted-in staging Git revision. NOT public launch approval.');
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary, 'utf8');
  }
}
