#!/usr/bin/env bash
# Requires an existing offline-only built preview on 127.0.0.1:4173.
# Synthetic build stays on loopback, all auth/vault requests intercepted by the browser.
set -euo pipefail
cd "$(dirname "$0")/.."
synthetic_dir="$(mktemp -d)"
pid=""
cleanup(){ if [[ -n "$pid" ]]; then kill "$pid" 2>/dev/null || true; fi; rm -rf "$synthetic_dir"; }
trap cleanup EXIT
VITE_ZAKARIA_STAGING_AUTH=true VITE_ZAKARIA_STAGING_VAULT=true VITE_ZAKARIA_STAGING_TIMETABLE=true VITE_ZAKARIA_STAGING_LIVE_AI=true VITE_ZAKARIA_AI_FUNCTION=zakaria-ai-chat-staging VITE_SUPABASE_URL=https://xuibdmkeuuildziobylk.supabase.co VITE_SUPABASE_ANON_KEY=sb_publishable_fixture ./node_modules/.bin/vite build --outDir "$synthetic_dir/dist"
./node_modules/.bin/vite preview --outDir "$synthetic_dir/dist" --host 127.0.0.1 --port 4174 --strictPort > "$synthetic_dir/preview.log" 2>&1 &
pid=$!
node scripts/rc67-preview-ready.mjs 4174 "$synthetic_dir/dist/index.html" "$pid" || { cat "$synthetic_dir/preview.log"; exit 1; }
result=0
ZAKARIA_BROWSER_BASE=http://127.0.0.1:4174 ZAKARIA_OFFLINE_BASE=http://127.0.0.1:4173 node scripts/rc62-cloud-browser.mjs || result=1
ZAKARIA_BROWSER_BASE=http://127.0.0.1:4174 ZAKARIA_OFFLINE_BASE=http://127.0.0.1:4173 node scripts/rc63-timetable-browser.mjs || result=1
ZAKARIA_BROWSER_BASE=http://127.0.0.1:4174 ZAKARIA_OFFLINE_BASE=http://127.0.0.1:4173 node scripts/rc64-chat-consent-browser.mjs || result=1
exit "$result"
