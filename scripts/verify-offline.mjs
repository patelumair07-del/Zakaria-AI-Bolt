/**
 * Run the full dependency-free source-safety and mocked-integration suite.
 * This is deliberately separate from Vitest, the production build, and live
 * network checks: passing here is useful evidence, but not release approval.
 */
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const suites = [
  { file: "scripts/smoke-guided-start-accessibility.mjs", expected: 6 },
  { file: "scripts/smoke-chat-accessibility.mjs", expected: 7 },
  { file: "scripts/smoke-route-focus-accessibility.mjs", expected: 9 },
  { file: "scripts/smoke-chat-button-semantics.mjs", expected: 2 },
  { file: "scripts/smoke-chat-prompt-disclosure.mjs", expected: 8 },
  { file: "scripts/smoke-official-contact-freshness.mjs", expected: 5 },
  { file: "scripts/smoke-v169-explore-pathways.mjs", expected: 12 },
  { file: "scripts/smoke-all-destination-mounts.mjs", expected: 4 },
  { file: "scripts/smoke-v164-focus-and-visual.mjs", expected: 25 },
  { file: "scripts/smoke-v163-guided-and-visual.mjs", expected: 48 },
  { file: "scripts/smoke-v162-performance.mjs", expected: 34 },
  { file: "scripts/smoke-v161-public-demo-share.mjs", expected: 27 },
  { file: "scripts/smoke-v160-stats-dashboard.mjs", expected: 43 },
  { file: "scripts/smoke-v159-notebook-import-guard.mjs", expected: 20 },
  { file: "scripts/smoke-v158-study-progress-backup.mjs", expected: 58 },
  { file: "scripts/smoke-v157-opt-in-progress.mjs", expected: 44 },
  { file: "scripts/smoke-v156-course-isolation.mjs", expected: 12 },
  { file: "scripts/smoke-v155-preserve-study.mjs", expected: 7 },
  { file: "scripts/smoke-v154-consolidation.mjs", expected: 24 },
  { file: "scripts/smoke-v153-original-vision.mjs", expected: 19 },
  { file: "scripts/smoke-v151-chat-and-review.mjs", expected: 62 },
  { file: "scripts/smoke-v150-student-hub.mjs", expected: 79 },
  { file: "scripts/smoke-v149-simpler-website.mjs", expected: 33 },
  { file: "scripts/smoke-v148-staging-scope-readiness.mjs", expected: 21 },
  { file: "scripts/smoke-v147-zero-spend-staging-gateway.mjs", expected: 17 },
  { file: "scripts/smoke-v143-connected-build.mjs", expected: 16 },
  { file: "scripts/smoke-v143-first-load-react-offline.mjs", expected: 22 },
  { file: "scripts/smoke-offline-cache-stamp.mjs", expected: 10 },
  { file: "scripts/smoke-v142-blank-forwarded.mjs", expected: 21 },
  { file: "scripts/smoke-v141-deployed-chunk-graph.mjs", expected: 26 },
  { file: "scripts/smoke-v140-deployed-backend-binding.mjs", expected: 20 },
  { file: "scripts/smoke-v139-paid-canary-gate.mjs", expected: 24 },
  { file: "scripts/smoke-v138-staging-scope-and-provider.mjs", expected: 33 },
  { file: "scripts/smoke-v137-forwarding-chain.mjs", expected: 20 },
  { file: "scripts/smoke-v136-proxy-identifiers.mjs", expected: 22 },
  { file: "scripts/smoke-v135-ci-evidence.mjs", expected: 20 },
  { file: "scripts/smoke-v134-npm-unblock.mjs", expected: 18 },
  { file: "scripts/smoke-v133-stack-runtime.mjs", expected: 27 },
  { file: "scripts/smoke-v132-ux-source-review.mjs", expected: 35 },
  { file: "scripts/smoke-v131-history-transport.mjs", expected: 47 },
  { file: "scripts/smoke-v130-launch-truth.mjs", expected: 50 },
  { file: "scripts/smoke-v129-merge-boundaries.mjs", expected: 35 },
  // v129: inherited editorial and consent tests joined to the security branch.
  { file: "scripts/smoke-v128-editorial-redesign.mjs", expected: 43 },
  { file: "scripts/smoke-v127-reflection-consent.mjs", expected: 44 },
  { file: "scripts/smoke-v126-unified-full-pages.mjs", expected: 66 },
  { file: "scripts/smoke-v125-sensitive-session-cleanup.mjs", expected: 39 },
  { file: "scripts/smoke-v128-account-recovery-isolation.mjs", expected: 85 },
  { file: "scripts/smoke-v126-auth-runtime.mjs", expected: 25 },
  { file: "scripts/smoke-v127-account-boundaries.mjs", expected: 62 },
  { file: "scripts/smoke-v124-100-point-release.mjs", expected: 100 },
  { file: "scripts/smoke-v122-static-draft-deployment.mjs", expected: 52 },
  { file: "scripts/smoke-v123-hosted-draft.mjs", expected: 38 },
  { file: "scripts/smoke-v121-local-http-assets.mjs", expected: 23 },
  { file: "scripts/smoke-v120-zakaria-domain.mjs", expected: 35 },
  { file: "scripts/smoke-v120-website-share.mjs", expected: 9 },
  { file: "scripts/smoke-v119-custom-domain.mjs", expected: 47 },
  { file: "scripts/smoke-v118-pwa-readiness.mjs", expected: 29 },
  { file: "scripts/smoke-v118-hosting-package.mjs", expected: 31 },
  { file: "scripts/smoke-v117-installable-site.mjs", expected: 29 },
  { file: "scripts/smoke-v117-pwa-worker.mjs", expected: 19 },
  { file: "scripts/smoke-v116-downloadability.mjs", expected: 39 },
  { file: "scripts/smoke-v115-private-page-lifecycle.mjs", expected: 42 },
  { file: "scripts/smoke-v113-postgres-connection-guards.mjs", expected: 45 },
  { file: "scripts/smoke-v112-technical-release.mjs", expected: 68 },
  { file: "scripts/smoke-v111-staging-reauth.mjs", expected: 57 },
  { file: "scripts/smoke-v110-shared-deletion-limit.mjs", expected: 76 },
  { file: "scripts/smoke-v109-retention-source-provenance.mjs", expected: 58 },
  { file: "scripts/smoke-v108-account-delete-hardening.mjs", expected: 39 },
  { file: "scripts/smoke-v106-account-delete-cors.mjs", expected: 40 },
  { file: "scripts/smoke-v106-staging-deletion-cors.mjs", expected: 12 },
  { file: "scripts/smoke-v107-safeguarding-triage.mjs", expected: 136 },
  { file: "scripts/smoke-v105-reflection-lifecycle.mjs", expected: 53 },
  { file: "scripts/smoke-v104-seven-page-features.mjs", expected: 76 },
  { file: "scripts/smoke-v103-seven-main-pages.mjs", expected: 69 },
  { file: "scripts/smoke-v100-full-tabs.mjs", expected: 59 },
  { file: "scripts/smoke-v101-connected-pages.mjs", expected: 107 },
  { file: "scripts/smoke-v102-mobile-navigation.mjs", expected: 66 },
  { file: "scripts/smoke-v95-release-browser-gate.mjs", expected: 22 },
  { file: "scripts/smoke-v89-source-and-local-intent.mjs", expected: 54 },
  { file: "scripts/smoke-v88-quran-answer-integrity.mjs", expected: 108 },
  { file: "scripts/smoke-v88-mocked-edge-routing.mjs", expected: 199 },
  { file: "scripts/smoke-v91-chat-privacy-boundary.mjs", expected: 60 },
  { file: "scripts/smoke-v92-private-send-block.mjs", expected: 38 },
  { file: "scripts/smoke-v93-chat-history-consent.mjs", expected: 37 },
  { file: "scripts/smoke-v94-privacy-60.mjs", expected: 60 },
  { file: "scripts/smoke-v96-privacy-500.mjs", expected: 500 },
  { file: "scripts/smoke-v97-production-provider-policy.mjs", expected: 31 },
  { file: "scripts/smoke-v98-browser-origin.mjs", expected: 53 },
  { file: "scripts/smoke-v98-staging-cors-gate.mjs", expected: 17 },
  { file: "scripts/smoke-v99-provider-budget-gate.mjs", expected: 25 },
  { file: "scripts/stress-v96-privacy-5m.mjs", expected: 5_000_000 },
  { file: "scripts/smoke-v94-141-source-suites.mjs", expected: 537, suiteCount: 141 },
  { file: "scripts/stress-v94-90m-numeric-boundaries.mjs", expected: 90_000_000 },
  { file: "scripts/smoke-v90-bounded-http-request.mjs", expected: 26 },
  { file: "scripts/smoke-v87-chat-trust.mjs", expected: 188 },
  { file: "scripts/smoke-v85-deen-activities.mjs", expected: 220 },
  { file: "scripts/smoke-v84-activities.mjs", expected: 1 },
  { file: "scripts/smoke-v83-learning-goals.mjs", expected: 8 },
  { file: "scripts/smoke-v82-surah-practice.mjs", expected: 473 },
  { file: "scripts/smoke-v82-source-review.mjs", expected: 34 },
  { file: "scripts/smoke-v82-timetable-truth.mjs", expected: 23 },
  { file: "scripts/smoke-v165-local-date-request-boundaries.mjs", expected: 47 },
  { file: "scripts/smoke-v168-account-privacy-races.mjs", expected: 27 },
  { file: "scripts/smoke-v81-encrypted-salah-backup.mjs", expected: 25 },
  { file: "scripts/smoke-v81-salah-privacy.mjs", expected: 67 },
  { file: "scripts/smoke-v81-private-archive-race.mjs", expected: 22 },
  { file: "scripts/smoke-v79-production-dist.mjs", expected: 21 },
  { file: "scripts/smoke-v79-server-age-gate.mjs", expected: 28 },
  { file: "scripts/smoke-v78-staging-assets.mjs", expected: 27 },
  { file: "scripts/smoke-v77-account-deletion-privacy.mjs", expected: 5 },
  { file: "scripts/smoke-v77-hosting-headers.mjs", expected: 16 },
  { file: "scripts/smoke-v77-staging-gate.mjs", expected: 12 },
  { file: "scripts/smoke-v77-session-storage.mjs", expected: 13 },
  { file: "scripts/smoke-v76-timetable-source-contract.mjs", expected: 45 },
  { file: "scripts/smoke-v76-timetable-http.mjs", expected: 16 },
  { file: "scripts/smoke-v75-edge-timetable.mjs", expected: 39 },
  { file: "scripts/smoke-v75-upstream-throttle.mjs", expected: 11 },
  { file: "scripts/smoke-v74-london-dst.mjs", expected: 18 },
  { file: "scripts/smoke-encrypted-private-backups-v74.mjs", expected: 29 },
  { file: "scripts/smoke-v74-saved-chat-archive.mjs", expected: 24 },
  { file: "scripts/smoke-notebook-account-isolation-v71.mjs", expected: 15 },
  { file: "scripts/smoke-account-session-boundaries-v71.mjs", expected: 16 },
  { file: "scripts/smoke-saved-chat-export-v71.mjs", expected: 22 },
  { file: "scripts/smoke-saved-chat-quota-v71.mjs", expected: 18 },
  { file: "scripts/smoke-official-time-validation-v71.mjs", expected: 24 },
  { file: "scripts/smoke-public-rest-and-account-isolation.mjs", expected: 23 },
  { file: "scripts/smoke-provider-cancellation-v71.mjs", expected: 10 },
  { file: "scripts/test-live-provider-network-v71.mjs", expected: 15 },
  { file: "scripts/smoke-fixed-unverified-local-response-v71.mjs", expected: 17 },
  { file: "scripts/smoke-groq-response-bounds-v71.mjs", expected: 21 },
  { file: "scripts/smoke-upstream-recovery.mjs", expected: 10 },
  { file: "scripts/smoke-safeguarding-provider-security-v71.mjs", expected: 12 },
  { file: "scripts/smoke-urdu-local-source-gate-v71.mjs", expected: 18 },
  { file: "scripts/smoke-service-worker-cache-v71.mjs", expected: 29 },
  { file: "scripts/smoke-auth-client-security.mjs", expected: 41 },
  { file: "scripts/smoke-built-browser-contract.mjs", expected: 12 },
  { file: "scripts/smoke-v114-seven-route-contract.mjs", expected: 47 },
  { file: "scripts/smoke-review-editorial-guards.mjs", expected: 60 },
  { file: "scripts/smoke-review-response-boundaries.mjs", expected: 22 },
  { file: "scripts/smoke-ci-diagnostics.mjs", expected: 8 },
  { file: "scripts/smoke-review-doc-consistency.mjs", expected: 12 },
  { file: "scripts/smoke-release-gate-integrity.mjs", expected: 7 },
  { file: "scripts/smoke-dev-workflow.mjs", expected: 12 },
  { file: "scripts/smoke-env-constraints.mjs", expected: 15 },
  { file: "scripts/smoke-accessibility-glossary.mjs", expected: 12 },
  { file: "scripts/smoke-dashboard-engine.mjs", expected: 18 },
  { file: "scripts/smoke-timetable-sync.mjs", expected: 25 },
  { file: "scripts/smoke-v72-public-json.mjs", expected: 16 },
  { file: "scripts/smoke-chat-retry-decision.mjs", expected: 2 },
  { file: "scripts/smoke-chat-export.mjs", expected: 7 },
  { file: "scripts/smoke-answer-feedback.mjs", expected: 27 },
  { file: "scripts/smoke-review-proposals.mjs", expected: 60 },
  { file: "scripts/smoke-scholar-question-prep.mjs", expected: 8 },
  { file: "scripts/smoke-deen-answer-modes.mjs", expected: 13 },
  { file: "scripts/smoke-visitor-guide.mjs", expected: 10 },
  { file: "scripts/smoke-scholar-escalation.mjs", expected: 14 },
  { file: "scripts/smoke-safeguarding.mjs", expected: 331 },
  { file: "scripts/smoke-community-alerts.mjs", expected: 21 },
  { file: "scripts/smoke-age-and-daily-deen.mjs", expected: 20 },
  { file: "scripts/smoke-account-deletion-safety.mjs", expected: 8 },
  { file: "scripts/smoke-account-recovery-safety.mjs", expected: 7 },
  { file: "scripts/smoke-hadith-lookup.mjs", expected: 18 },
  { file: "scripts/smoke-islamic-citation-safety.mjs", expected: 23 },
  { file: "scripts/smoke-islamic-topic-scope.mjs", expected: 82 },
  { file: "scripts/smoke-knowledge-provenance.mjs", expected: 14 },
  { file: "scripts/smoke-reviewed-knowledge-selection.mjs", expected: 45 },
  { file: "scripts/smoke-ai-quality-contract.mjs", expected: 23 },
  { file: "scripts/smoke-provider-response-validation.mjs", expected: 21 },
  { file: "scripts/smoke-source-validation-matrix.mjs", expected: 525 },
  { file: "scripts/smoke-source-validation-property-matrix.mjs", expected: 1500 },
  { file: "scripts/smoke-source-validation-valid-property-matrix.mjs", expected: 1500 },
  { file: "scripts/smoke-privacy-disclosure.mjs", expected: 10 },
  { file: "scripts/smoke-quran-provenance.mjs", expected: 8 },
  { file: "scripts/smoke-quran-frontend-edge-parity.mjs", expected: 462 },
  { file: "scripts/smoke-quran-reference-parser.mjs", expected: 6 },
  { file: "scripts/smoke-quran-fetch-bounds-v71.mjs", expected: 8 },
  { file: "scripts/smoke-saved-conversations.mjs", expected: 10 },
  { file: "scripts/smoke-saved-conversation-db-hardening.mjs", expected: 12 },
  { file: "scripts/smoke-rate-limit-privacy.mjs", expected: 13 },
  { file: "scripts/smoke-response-security-headers.mjs", expected: 4 },
  { file: "scripts/smoke-postgres-migration-harness.mjs", expected: 15 },
  { file: "scripts/smoke-pwa-offline.mjs", expected: 15 },
  { file: "scripts/smoke-honorific-formatting.mjs", expected: 15 },
  { file: "scripts/smoke-first-use-prompts.mjs", expected: 7 },
  { file: "scripts/smoke-pathway-accessibility.mjs", expected: 7 },
  { file: "scripts/smoke-zakaria-knowledge.mjs", expected: 126 },
  { file: "scripts/smoke-zakaria-live-parser.mjs", expected: 18 },
  { file: "scripts/test-zakaria-live-integration.mjs", expected: 14 },
  { file: "scripts/smoke-website-preview.mjs", expected: 31 },
  { file: "scripts/smoke-preview-deen-tools.mjs", expected: 14 },
  { file: "scripts/smoke-source-validation-adversarial-expansion.mjs", expected: 1347 },
  { file: "scripts/smoke-source-security-stress.mjs", expected: 4200 },
  { file: "scripts/smoke-deen-practice-tools.mjs", expected: 25 },
  { file: "scripts/smoke-interface-language.mjs", expected: 8 },
  { file: "scripts/smoke-interface-copy.mjs", expected: 26 },
  { file: "scripts/smoke-study-notebook.mjs", expected: 93 },
  { file: "scripts/smoke-v69-backup-and-quran-boundaries.mjs", expected: 507 },
  { file: "scripts/smoke-deen-backup-restore.mjs", expected: 28 },
  { file: "scripts/smoke-daily-dua.mjs", expected: 39 },
  { file: "scripts/smoke-daily-dua-property-matrix.mjs", expected: 89814 },
  { file: "scripts/smoke-million-citation-security-matrix.mjs", expected: 900000 },
  { file: "scripts/smoke-nine-million-ayah-boundaries.mjs", expected: 9000000 },
];

const MAX_PARALLEL_SUITES = Math.max(2, Math.min(6, Number(process.env.ZAKARIA_VERIFY_JOBS) || 6));

function runSuite(suite) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, ["--experimental-strip-types", suite.file], {
      cwd: root,
      stdio: ["ignore", "pipe", "pipe"],
      env: process.env,
    });
    let stdout = "";
    let stderr = "";
    let spawnError = null;
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk) => { stdout += chunk; });
    child.stderr.on("data", (chunk) => { stderr += chunk; });
    child.on("error", (error) => { spawnError = error; });
    child.on("close", (status) => {
      const combined = `${stdout}\n${stderr}`;
      const summaries = [...combined.matchAll(/(?:passed:[ \t]*)?(\d+)[ \t]*\/(\d+)(?:[ \t]+[^\n]*)?/gi)];
      const summary = summaries.at(-1);
      const dependencyFreeSummary = combined.match(/PASS:\s*(\d+)\s+dependency-free\b/i);
      const got = summary ? Number(summary[1]) : dependencyFreeSummary ? Number(dependencyFreeSummary[1]) : 0;
      const claimed = summary ? Number(summary[2]) : dependencyFreeSummary ? Number(dependencyFreeSummary[1]) : 0;
      // The source matrix explicitly runs 141 independent, individually failing
      // named tests; count those, not just the single process hosting them.
      const namedSuitesVerified = suite.suiteCount === undefined ||
        combined.includes(`named independent source-safety suites passed: ${suite.suiteCount}/${suite.suiteCount}`);
      const ok = !spawnError && status === 0 && (summary || dependencyFreeSummary) && got === claimed && got === suite.expected && namedSuitesVerified;
      resolve({ suite, stdout, stderr, status, spawnError, got, claimed, ok });
    });
  });
}

async function main() {
  let nextIndex = 0;
  const results = new Array(suites.length);
  async function worker() {
    while (true) {
      const index = nextIndex++;
      if (index >= suites.length) return;
      results[index] = await runSuite(suites[index]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(MAX_PARALLEL_SUITES, suites.length) }, () => worker()));

  let assertionsPassed = 0;
  let assertionsExpected = 0;
  let failures = 0;
  console.log("Zakaria AI — dependency-free verification suite");
  console.log(`Parallel execution: ${Math.min(MAX_PARALLEL_SUITES, suites.length)} workers`);
  console.log("These tests do not replace Vitest, typecheck, build, browser, live, or Supabase tests.\n");

  for (const result of results) {
    const { suite, stdout, stderr, status, spawnError, got, claimed, ok } = result;
    assertionsExpected += suite.expected;
    console.log(`\n===== ${suite.file} =====`);
    if (stdout) process.stdout.write(stdout);
    if (stderr) process.stderr.write(stderr);
    assertionsPassed += got;
    if (!ok) {
      failures += 1;
      console.error(`FAIL ${suite.file}: exit=${spawnError ? "spawn error" : status}, summary=${got}/${claimed}, expected=${suite.expected}/${suite.expected}${spawnError ? `, error=${spawnError.message}` : ""}`);
    } else {
      console.log(`SUITE PASS: ${got}/${suite.expected}`);
    }
  }

  const namedSuiteTotal = suites.reduce((sum, suite) => sum + (suite.suiteCount ?? 1), 0);
  console.log(`\nAggregate result: ${assertionsPassed}/${assertionsExpected} assertions across ${namedSuiteTotal} suites (${suites.length} runner processes).`);
  if (failures > 0 || assertionsPassed !== assertionsExpected) {
    console.error(`${failures} suite(s) failed or returned an unexpected assertion total.`);
    process.exitCode = 1;
  } else {
    console.log("All dependency-free suites passed. Full release gates remain separate.");
  }
}

await main();
