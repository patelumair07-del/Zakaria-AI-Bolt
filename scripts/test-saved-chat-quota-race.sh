#!/usr/bin/env bash
# Must run only on a disposable local PG test database after all migrations.
set -euo pipefail

# A standalone invocation must use the same guards as the migration runner.
# shellcheck source=assert-disposable-local-postgres.sh
source "$(dirname "${BASH_SOURCE[0]}")/assert-disposable-local-postgres.sh"
zakaria_assert_disposable_pg_env
zakaria_confirm_disposable_pg_target

uid='eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'
tmpdir=$(mktemp -d)
cleanup() {
  psql -X -q -v ON_ERROR_STOP=1 -c "DELETE FROM auth.users WHERE id = '$uid'::uuid" >/dev/null 2>&1 || true
  rm -rf "$tmpdir"
}
trap cleanup EXIT

psql -X -q -v ON_ERROR_STOP=1 -c "INSERT INTO auth.users (id, raw_user_meta_data) VALUES ('$uid'::uuid, '{\"display_name\":\"Quota Test User\",\"age_category\":\"adults\"}'::jsonb)"

# Thirty independent authenticated requests race to insert into the SAME user's
# account. The database-level quota must allow twenty and reject ten.
for i in $(seq 1 30); do
  (
    if psql -X -q -v ON_ERROR_STOP=1 >"$tmpdir/$i.log" 2>&1 <<SQL
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '$uid', true);
INSERT INTO public.saved_conversations (user_id, title, messages)
VALUES (auth.uid(), 'Concurrent quota test $i', '[]'::jsonb);
COMMIT;
SQL
    then echo 0 > "$tmpdir/$i.status"
    else echo 1 > "$tmpdir/$i.status"
    fi
  ) &
done
wait

# Do not count unrelated connection or permission errors as a successful quota rejection.
for i in $(seq 1 30); do
  if [[ "$(cat "$tmpdir/$i.status")" == '1' ]] && ! grep -q 'saved-conversation limit reached' "$tmpdir/$i.log"; then
    echo "FAIL: concurrent insert $i failed for a reason other than the quota:" >&2
    cat "$tmpdir/$i.log" >&2
    exit 1
  fi
done

success=$(grep -l '^0$' "$tmpdir"/*.status | wc -l | tr -d ' ')
rejected=$(grep -l '^1$' "$tmpdir"/*.status | wc -l | tr -d ' ')
count=$(psql -X -A -t -v ON_ERROR_STOP=1 -c "SELECT count(*) FROM public.saved_conversations WHERE user_id = '$uid'::uuid")

if [[ "$success" != '20' || "$rejected" != '10' || "$count" != '20' ]]; then
  echo "FAIL: concurrent saved-chat quota expected 20 successes and 10 rejections; observed success=$success rejection=$rejected persisted=$count" >&2
  exit 1
fi

echo 'PASS: twenty authenticated concurrent inserts succeeded, ten were rejected, and exactly twenty rows were persisted.'
