# RC66 — Resumable connector receiver and consolidated release history

RC66 integrates the two RC65 development histories. The original development head eafdb0b retains the signed editorial receipt recheck, 960-byte connector codec, and evidence-weighted scores 87/73/22. The alternate head f898799 contributes the separate smaller-frame fallback, existing transfer integration tests, and documentation. Neither codec is replaced. No production branch or hosting configuration changes.

The 960-byte codec now has a persistent receiver that can accept individually validated batches in any batch order, recover missing batches after a process restart, accept identical retries, reject conflicting retries, and reconstruct only a file matching an independently trusted SHA-256. It never overwrites an existing output. Use private local directories on Linux with Node 22 or newer. Do not share or transmit credentials.

## Offline receiver commands

On a trusted sender use the existing rc65-connector-frames.mjs describe FILE command to obtain descriptor JSON and independently record its digest. Transfer the descriptor to the receiver separately. Save each emit FILE OFFSET COUNT result as JSONL (maximum eight frames, aligned offsets 0, 8, 16, etc.; the last batch may be shorter).

On the receiver:
- node scripts/rc66-receiver.mjs init SPOOL DESCRIPTOR.json TRUSTED_SHA256
- node scripts/rc66-receiver.mjs accept SPOOL DESCRIPTOR.json TRUSTED_SHA256 OFFSET BATCH.jsonl
- node scripts/rc66-receiver.mjs status SPOOL DESCRIPTOR.json TRUSTED_SHA256
- node scripts/rc66-receiver.mjs finish SPOOL DESCRIPTOR.json TRUSTED_SHA256 OUTPUT

The status command revalidates stored batches and reports missing offsets. Retry only missing batches; do not overwrite existing files. If a stored batch is corrupt, recreate the spool in a fresh directory using the trusted pin. A conflicting retry fails closed. Complete transfer does not imply production approval. Run the existing audited RC63 artifact restoration and release gate before any authorised deployment. This tool does not provide encryption or authenticate a sender; use independent trusted digest pins and private directories. A crash during a temporary file write may leave an unexpected temporary directory; recreate the spool if necessary. No claim of power-loss durability or concurrent writer coordination.

## Verification, 26 November 2026
Exact Git blob IDs for the upstream codec and the three alternate RC65 script/test files checked against local copies. Local Node 22.16.0: 13/13 selected Node tests passed (8 prior alternate-branch tests and 5 new receiver tests). The new tests include 600629-byte synthetic binary transfer, incomplete finish, out-of-order batches, identical retry, final whole-file hash, malformed batches, missing offsets, zero bytes, symlink output, and independent CLI processes. No real application build or browser test in this session; the full repository and dependencies were unavailable locally and npm registry DNS resolution failed. Actual GitHub Actions run 45814534821 reports three failed jobs with runner_id 0 and no steps, so no application-level failure can be inferred from that run. Actual cross-connector production artifact transfer and deployment remain outstanding. No authorisation, reviewer enrolment, religious publication, external AI calls or paid runner activity. Scores remain 87/73/22. Preserve both parent commits and use the consolidated branch for future work.
