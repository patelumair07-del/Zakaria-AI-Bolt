# RC58 — multitasking development evidence

## Track 1: Secure transfer
A separate temporary portfolio envelope uses WebCrypto AES-256-GCM, PBKDF2-SHA256 (600000 iterations), independent 16-byte salt and 12-byte IV, distinct authenticated context, strict canonical base64, bounded ciphertext and no plaintext fallback. Decryption only produces an in-memory preview after validation by the existing RC55 codec. Explicit confirmation is required to replace the portfolio; legacy records and active workshop stay unchanged. Account changes, unmount and changed entries invalidate pending results. Not a cloud sync service or formal cryptographic audit.

## Track 2: Integrated education
Cross-course follow-up deduplicates overlapping Hifz ayahs across Sabaq/Sabqi/Manzil, retains the most cautious recorded mark, tracks observation count, separates teacher questions and allocates five-minute practice suggestions within a 5–120 minute budget. No assessment or teacher assignment implied.

## Track 3: Release verification
First commit 269655604f3b8feebaf6d8c26a34c6b3627a3a44. 5,209 isolated planner assertions passed with the existing RC55 validator and bounds extracted from repository metadata. Exact crypto/planner module locally reconstructed; git hash-object matched connector blob SHA 5d63787449a840e7511e4773477f006fd53485e6. Node 22.16.0 real WebCrypto 71 assertions passed (randomisation, authenticated rejection, format, 24 KB and multilingual round-trip). Local test used identical crypto test body with a local import path. Added dependency-free Node scripts, Vitest and Chromium suite (browser and full build not run). CI remained failing at RC57. Keep RC53 accepted rollback and 81/72/16 unchanged. No production deployment, account creation, paid model use or database change.

Third review: RC58 controls moved to a sibling details panel so the original RC55 single-summary interaction and selectors remain intact; browser test still covers both panels. Static review only. No full browser result claimed.
