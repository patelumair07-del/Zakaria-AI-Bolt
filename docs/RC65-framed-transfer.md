# RC65 — Bounded release transfer recovery

This additive tool supplements RC63's existing artifact pack/restore and audit, without modifying the application or enabling staging features. The transport problem is connector truncation of large text blocks. A single frame carries at most 384 raw bytes and is less than 1024 ASCII characters. It can be requested separately and retransmitted independently.

## Offline workflow (Linux, Node 22+)
1. Run the existing RC63 pack command against a tested build. Independently retain its exact candidate SHA and trusted manifest SHA-256.
2. For each RC63 manifest or part file, run `node scripts/rc65-framed-transfer.mjs meta FILE` on the trusted sender; retain the file digest and count independently from the received frames.
3. Request `node scripts/rc65-framed-transfer.mjs frame FILE INDEX` for each index (zero-based). Save exact JSON output as one line per frame in a receiver JSONL file. Request missing indexes again; identical duplicates and unordered frames are accepted.
4. Run `node scripts/rc65-framed-transfer.mjs restore FRAMES.jsonl OUTPUT TRUSTED_SHA256`. Existing outputs are never overwritten. A missing, malformed, substituted or truncated frame must fail. Verify the receiver's file digest against the independently recorded sender digest.
5. Repeat for every RC63 file. Run RC63 restore against the original independently trusted manifest digest and candidate commit; run reproducible-build comparison and bundle audit. Do not deploy unless the independent release gate and protected-environment acceptance also pass.

Use private trusted working directories. Do not treat hashes provided by the untrusted receiver as pins. This is an integrity transport, not encryption, authentication, authorisation, or deployment approval. Input files are bounded to 2 MB; receiver JSONL to 9 MB. No secrets or actual religious content should be transferred via this tool.

Local Node 22.16.0 verification: seven tests passed, covering binary and empty files, frame size, reordering, duplicate recovery, missing/truncated data, wrong pins, cross-file substitution, forged frame hashes, exclusive publication, metadata bounds, and symlink rejection. Full build, real connector transfer of a release, protected deployment, scholar review, and live model acceptance are not asserted.

Integrated regression: the exact RC63 pack/restore and bundle audit sources were matched against repository Git blob IDs. All eight RC65 tests passed locally. A 558923-byte synthetic bundle (95 RC63 chunks, 1988 RC65 frames) was restored byte-for-byte after deliberately dropping a manifest frame, rejecting the incomplete restore, then retrying. The existing npm test script automatically includes the new integration test. Actual remote connector transport and production acceptance remain unverified.
