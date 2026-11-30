#!/usr/bin/env bash
# Independent acceptance, run in an isolated private checkout with no live credentials.
set -euo pipefail
cd "$(dirname "$0")/.."
export VITE_ZAKARIA_STAGING_AUTH=false VITE_ZAKARIA_STAGING_LIVE_AI=false VITE_ZAKARIA_STAGING_VAULT=false VITE_ZAKARIA_STAGING_TIMETABLE=false
node --version
npm --version
node scripts/rc58-crypto-check.mjs
node scripts/rc58-followup-check.mjs
npm ci --no-audit --no-fund
node scripts/rc47-offline-check.mjs
node scripts/rc48-offline-check.mjs
node scripts/rc49-offline-check.mjs
node scripts/rc49-isolation-evidence-check.mjs
node scripts/rc51-identity-check.mjs
node scripts/rc52-sources-check.mjs
node scripts/rc53-guide-check.mjs
npm run typecheck
npm test
npm run build
test -s dist/index.html
node scripts/audit-production-bundle.mjs dist
node --check scripts/staging-vault-isolation.mjs
# Browser tooling installed outside the locked application dependencies.
browser_dir="$(mktemp -d)"
server_pid=""
cleanup(){ if [[ -n "$server_pid" ]]; then kill "$server_pid" 2>/dev/null || true; fi; if [[ -L node_modules/playwright && "$(readlink node_modules/playwright)" == "$browser_dir/node_modules/playwright" ]]; then rm node_modules/playwright; fi; rm -rf "$browser_dir"; }
trap cleanup EXIT
npm install --prefix "$browser_dir" --no-save --no-package-lock --ignore-scripts --no-audit --no-fund playwright@1.56.1
test ! -e node_modules/playwright
ln -s "$browser_dir/node_modules/playwright" node_modules/playwright
if [[ -z "${ZAKARIA_CHROMIUM_PATH:-}" ]]; then "$browser_dir/node_modules/.bin/playwright" install chromium --only-shell; fi
npm run preview -- --host 127.0.0.1 --port 4173 > /tmp/zakaria-independent-preview.log 2>&1 &
server_pid=$!
ready=0
for attempt in $(seq 1 45); do if curl -fsS http://127.0.0.1:4173/ >/dev/null; then ready=1; break; fi; sleep 1; done
test "$ready" = 1
result=0
for suite in rc44-all-route-browser rc32-home-browser rc32-native-storage-browser rc51-brand-browser rc52-source-browser rc53-guide-browser rc54-review-browser rc55-portfolio-browser rc56-knowledge-browser rc57-source-assistant-browser rc58-portfolio-browser rc60-privacy-browser; do node "scripts/$suite.mjs" || result=1; done
bash scripts/rc62-synthetic-acceptance.sh || result=1
exit "$result"
