# DeepSeek review instructions — Zakaria AI v30

Please inspect BOTH the project source ZIP contents and the standalone HTML preview (`Zakaria-AI-Website-Preview.html` / `Zakaria-AI-Website-Preview-v30.html`). Open the HTML in a browser and interact with it; inspect the source code independently. Do not review only screenshots or README files.

Project context: an independent prototype intended for the Zakaria Masjid community in Dewsbury, West Yorkshire. It is not an official service and must not imply mosque endorsement. It should answer only Islam/Deen-related questions when a live model is eventually connected; distinguish verified local mosque information from general Islamic learning; never invent prayer times, announcements, Qur'an/hadith references or citations; never claim to be an Imam/Mufti; refer personal rulings to qualified scholars. The current HTML preview uses canned demo replies and no backend.

Please verify these v30 fixes with exact reproduction steps and evidence:
1. `.sr-only` exists and the answer status is visually hidden but available to assistive tech.
2. Send a question, click Clear chat before the 550ms reply, and verify the stale response does not return.
3. Toggle Urdu/English, reload, and clear chat while Urdu is active. Check leading spaces, persistence, and the partial Urdu banner.
4. Confirm six pathway buttons initially expose `aria-pressed=false` and state changes correctly on selection.
5. Confirm screen-reader status announces both user questions and demo replies.
6. Confirm send button disabled/“Preparing…” while pending and returns to Send after completion.
7. Confirm answer article semantics do not include report/copy/follow-up controls.
8. Open report dialog after an earlier report; verify draft reset and that backdrop click doesn't discard a note.
9. Confirm pathway search count is correct on initial load and after filtering.
10. Test keyboard-only use, reduced-motion preference, mobile layout, dark mode, console errors, and basic contrast.

Also inspect React/Vite/Supabase source for security, prompt injection, privacy, Islamic scope, source verification, rate limits, and safeguards. Separate preview findings from app/backend findings. Give severity, exact file/line, reproduction, evidence, and recommended fix. State exactly which tests you ran and which you did not. Do not claim launch/pilot readiness without a vetted source corpus, independent religious review, tested safeguarding, privacy/data policy, human escalation, and formal permission from the mosque. Please do not silently edit source files; return recommendations/patches separately for the owner to review.
