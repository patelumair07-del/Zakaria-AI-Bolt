/**
 * Explicit operator approval + exact Supabase PROJECT pin for a billable Groq
 * canary. This gate runs BEFORE network I/O; it never accepts a secret as an
 * input, prints an endpoint, or decides that a project is truly disposable.
 */
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function paidStagingApprovalIssues({ approved, expectedProjectRef, projectUrl } = {}) {
  const issues = [];
  if (approved !== '1') issues.push('paid-model canary not explicitly approved');
  if (typeof expectedProjectRef !== 'string' || !/^[a-z0-9]{20,}$/.test(expectedProjectRef)) {
    issues.push('expected disposable Supabase project reference missing or invalid');
  }
  let actualProjectRef = null;
  try {
    const parsed = new URL(projectUrl);
    if (parsed.protocol === 'https:' && !parsed.port && !parsed.username && !parsed.password &&
        parsed.pathname === '/' && !parsed.search && !parsed.hash &&
        /^[a-z0-9]{20,}\.supabase\.(?:co|in)$/.test(parsed.hostname)) {
      actualProjectRef = parsed.hostname.split('.')[0];
    }
  } catch { /* Fail closed. */ }
  if (!actualProjectRef || actualProjectRef !== expectedProjectRef) {
    issues.push('configured Supabase staging URL does not match the pinned project reference');
  }
  return issues;
}

const invoked = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invoked) {
  const issues = paidStagingApprovalIssues({
    approved: process.env.ZAKARIA_STAGING_PAID_CANARY_APPROVED,
    expectedProjectRef: process.env.ZAKARIA_STAGING_EXPECTED_PROJECT_REF,
    projectUrl: process.env.ZAKARIA_STAGING_SUPABASE_URL,
  });
  if (issues.length) {
    console.error('BLOCKED: ' + issues.join('; ') + '. No paid-model request was sent.');
    process.exitCode = 2;
  } else {
    console.log('PASS: explicit one-run operator approval and exact staging project pin provided. This does NOT prove the project is disposable.');
  }
}
