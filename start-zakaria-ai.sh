#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "Install Node.js 22 LTS (including npm), then run this script again." >&2
  exit 1
fi
echo "Installing project dependencies (internet access required)..."
npm ci
echo "Starting Zakaria AI at http://localhost:5173"
echo "Chat remains in labelled demo mode until Supabase and the server-side AI provider are configured."
exec npm run dev -- --host 127.0.0.1
