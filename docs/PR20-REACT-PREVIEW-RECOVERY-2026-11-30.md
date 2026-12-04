# PR #20 React preview recovery — 30 November 2026

## Outcome

Recovered the compiled React build artifact from GitHub Actions run **44939938398** for PR #20 in `patelumair07-del/Zakaria-AI-Bolt`. The artifact is stored locally in a separate folder and served as a local-only preview.

- PR #20: https://github.com/patelumair07-del/Zakaria-AI-Bolt/pull/20
- PR head: `4ea6d9a556e5f5fc58beb2b2a3b57a48d08a85`
- PR base: `ce73259097b8abd6241cfc162d3fdd135ab077fd`
- CI synthetic merge commit: `80e147a32177ca502e737e6a02aa30df4ff803b7`
- GitHub commit message confirms the merge of the PR head into the intended base.
- Workflow artifact ID: `14721069030`
- Artifact label: `zakaria-v134-react-node22` (legacy label; do not treat it as the source revision)
- Artifact SHA-256: `1911527dff5ca7fa127d0b836d0065de1d38dbd81e3a62993d7d57a493f30184`
- Embedded `dist/build-info.json` revision: `80e147a32177ca502e737e6a02aa30df4ff803b7`

## Local preview

- Folder: `/home/patelumzino/zakaria-workbench/pr20-react-preview-20261130/dist`
- URL: `http://localhost:4187/`
- Python static server PID: 2457, bound to `0.0.0.0:4187`
- Local preview only; not Netlify, public hosting, or production deployment.

## Verification

| Check | Result |
|---|---:|
| Artifact SHA-256 against GitHub artifact digest | PASS |
| Extracted compiled distribution | 21 files |
| HTTP fetch of every distribution file | 21/21 passed |
| Node syntax checks of JavaScript bundles/chunks | 14/14 passed |
| Heuristic secret scan of JS/HTML/JSON | 0 matches for selected Groq/Supabase/OpenAI secret patterns |
| Local preview root HTTP | 200 |

The artifact is compiled output only, not the complete editable source tree. Its legacy artifact label is misleading; embedded build metadata and the GitHub synthetic-merge commit message establish provenance.

## Original product scope preserved in PR #20

The seven primary pages remain Daily Reflection, Your Journey, Ask Zakaria AI, Explore, How It Works, Community and Start Here. Wider navigation includes Qur'an/Hadith references, duas, Surah practice, Hifz/Alimiyyah/Sanatayn/foundations study tracks, guided activities, source review, Deen tools, Salah tracking, prayer information, community updates, visitor information, scholar-question preparation, notebook and optional accounts.

Community code includes a local-notice feed with explicit unavailable/empty states and a searchable directory of official Zakaria/Rida links. These are not live synced feeds or institutional endorsements. The student workspace keeps notes and chat out of the server by default; explicitly opted-in checkmarks may be saved in unencrypted browser storage.

## Limits and safety

- Preview of the PR #20 candidate compiled in CI; not merged or deployed.
- No live Supabase Auth/RLS, Groq provider, real mosque data, current timetable, official announcement feed or production integration was tested in this recovery.
- UI/source review only. Missing provider configuration must remain an explicit unavailable state, never scripted fake AI output.
- No spending, billing changes, production changes, Netlify changes, PR merge or public deployment.
- Existing workbench and port 4173 were left untouched; this preview uses a separate folder and port 4187.
