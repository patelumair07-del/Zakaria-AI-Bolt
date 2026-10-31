# Zakaria AI v157 — Opt-in course checkmark persistence

## Delivered in the React draft (built on v156)
- **Device-only optional saving** for exactly 12 self-reported practice checkmarks: 3 each for Hifz, Alimiyyah, Sanatayn, and Foundations / Naazirah / Tajweed / Arabic.
- Saving is OFF for new visitors. A prior opted-in v157 record with `consent:true` can automatically restore its checkmarks when that same browser profile and account opens the Study Hub again.
- Progress is stored **only in browser localStorage and is NOT encrypted**. This is not cloud account data, secure storage on a shared device, grading, recitation verification, or automatic persistence of sensitive study notes.
- Guest and signed-in users have distinct local storage keys; signed-in account IDs must validate as UUIDs. React remounts on account switch, preventing cross-user in-memory carryover. Storage keys are privacy partitioning only, not authentication or RLS.
- **Forget saved checkmarks** button deletes the browser record and disables future saving. Disabling the save toggle also attempts deletion. If deletion fails, the UI warns explicitly.
- Persist **only boolean checkmarks**. Never persist lesson/reference text, reflection entries, self-review/flashcard decisions, chat content, saved answers, Salah times or authenticated session secrets in the new store.
- Strict parser/serializer: schema v1, consent flag, four allowed course IDs only, three booleans each, valid timestamp and bounded JSON size. Unknown fields, malformed data, type mismatches and oversized input fail closed.
- Document exit/BFCache clears transient private state but does not overwrite opted-in saved checkmarks with blank records. Returning after BFCache requires a reload to restore. An explicit opt-in after restoration enables new writes.
- Four existing independent progress bars, the original seven main pages, Zakaria and Rida community, 220-requirement registry, IP/LPR Not measured indicators, existing student checklists and account/privacy boundaries are maintained.
- Adds 35 independent storage/consent/isolation checks to the offline CI, preserves all earlier checks while updating outdated assertions.
- No Supabase or GitHub main-branch schema changes, no paid provider calls, no domain promotion, no claim that notifications work when website is closed.

## Next
- Browser interaction regression specifically testing refresh/restore and shared-device switching, ideally in Playwright or Chromium DevTools in CI.
- Optional **encrypted** cloud-backed progress requires consent design, secure authentication, row level security, retention/deletion and safeguarding review before a backend write.
- Integrate configurable personal amaal reminders from the independent standalone prototype carefully without replacing established DeenPracticeTools behaviour.
