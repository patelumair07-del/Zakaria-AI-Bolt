#!/usr/bin/env bash
# Shared fail-closed guards for every DESTRUCTIVE, disposable-database test.
# Source from the migration runner and the standalone quota-race runner.
# These cannot prove that localhost is not a tunnel to a remote database;
# operators must still use an isolated, disposable local PostgreSQL service.

zakaria_assert_disposable_pg_env() {
  if [[ "${ZAKARIA_ALLOW_DISPOSABLE_DB_TEST:-}" != '1' ]]; then
    echo 'REFUSED: explicit disposable DB opt-in ZAKARIA_ALLOW_DISPOSABLE_DB_TEST=1 required.' >&2
    return 2
  fi
  case "${PGHOST:-localhost}" in
    localhost|127.0.0.1|::1) ;;
    *) echo 'REFUSED: PGHOST is not a loopback host.' >&2; return 2 ;;
  esac
  # Libpq PGHOSTADDR overrides PGHOST, including when PGHOST looks safe.
  if [[ -n "${PGHOSTADDR:-}" ]]; then
    echo 'REFUSED: PGHOSTADDR must be unset; it can override the loopback hostname.' >&2
    return 2
  fi
  # Service files can replace connection targets; no indirection in a destructive test.
  if [[ -n "${PGSERVICE:-}" || -n "${PGSERVICEFILE:-}" ]]; then
    echo 'REFUSED: PGSERVICE and PGSERVICEFILE must be unset.' >&2
    return 2
  fi
  # Libpq permits database URIs and keyword/value connection strings as
  # PGDATABASE. Restrict to plain identifiers, never echo a possible password.
  if [[ ! "${PGDATABASE:-}" =~ ^[a-zA-Z0-9_-]+$ ]]; then
    echo 'REFUSED: PGDATABASE must be a plain database name, not a URI or connection string.' >&2
    return 2
  fi
  if [[ ! "$PGDATABASE" =~ (^|[_-])test($|[_-]) ]]; then
    echo "REFUSED: PGDATABASE must contain 'test' as a delimited word." >&2
    return 2
  fi
  if [[ ! "${PGPORT:-5432}" =~ ^[0-9]{1,5}$ ]] || (( 10#${PGPORT:-5432} < 1 || 10#${PGPORT:-5432} > 65535 )); then
    echo 'REFUSED: PGPORT must be a valid numeric TCP port.' >&2
    return 2
  fi
}

zakaria_confirm_disposable_pg_target() {
  # Extra read-only safety check against the actual connected server and DB.
  # -X suppresses .psqlrc; no SQL writes are permitted before this check.
  local identity
  if ! identity="$(psql -X -A -t -v ON_ERROR_STOP=1 -c "SELECT current_database() || '|' || COALESCE(host(inet_server_addr()), 'local-socket');" 2>/dev/null)"; then
    echo 'REFUSED: unable to verify PostgreSQL connection identity.' >&2
    return 2
  fi
  case "$identity" in
    "${PGDATABASE}|127.0.0.1"|"${PGDATABASE}|::1"|"${PGDATABASE}|local-socket") return 0 ;;
  esac
  # GitHub Actions' local PostgreSQL Docker service can present a 172.16/12
  # bridge-side address despite PGHOST=localhost on the runner. Permit ONLY
  # that private bridge range, with validated IPv4 octets. The libpq target
  # settings above remain restricted to loopback and no address overrides.
  if [[ "${GITHUB_ACTIONS:-}" != 'true' && "$identity" =~ ^${PGDATABASE}\|172\.([0-9]{1,2})\.([0-9]{1,3})\.([0-9]{1,3})$ ]]; then
    local second="${BASH_REMATCH[1]}" third="${BASH_REMATCH[2]}" fourth="${BASH_REMATCH[3]}"
    if (( 10#$second >= 16 && 10#$second <= 31 && 10#$third <= 255 && 10#$fourth <= 255 )); then
      return 0
    fi
  fi
  # Other Docker service networks can use 10/8 or 192.168/16.
  # Do not trust those ranges: prove the address matches the runner's own
  # published postgres:16 service container before running destructive SQL.
  if [[ "${GITHUB_ACTIONS:-}" == 'true' ]] && command -v docker >/dev/null 2>&1; then
    local target="${identity#*|}" container published bridge
    while IFS= read -r container; do
      [[ -n "$container" ]] || continue
      published="$(docker port "$container" 5432/tcp 2>/dev/null)" || continue
      grep -Eq ":${PGPORT}([[:space:]]|$)" <<< "$published" || continue
      while IFS= read -r bridge; do
        [[ -n "$bridge" && "$bridge" == "$target" ]] && return 0
      done < <(docker inspect --format '{{range .NetworkSettings.Networks}}{{println .IPAddress}}{{end}}' "$container" 2>/dev/null)
    done < <(docker ps --filter 'ancestor=postgres:16' --format '{{.ID}}' 2>/dev/null)
  fi
  # Debug only the validated test DB name and server network address; never
  # print URI, username, password, environment or credentials.
  if [[ "${GITHUB_ACTIONS:-}" == 'true' ]]; then
    printf 'CI disposable PostgreSQL diagnostic: connected=%s, expected=local Docker postgres:16 on port %s\n' "$identity" "$PGPORT" >&2
    docker ps --filter 'ancestor=postgres:16' --format 'CI local Docker container: {{.ID}} {{.Image}} {{.Ports}}' >&2 || true
    local debug_container
    while IFS= read -r debug_container; do
      [[ -n "$debug_container" ]] || continue
      docker inspect --format 'CI Docker network address: {{range .NetworkSettings.Networks}}{{.IPAddress}} {{end}}' "$debug_container" >&2 || true
      docker port "$debug_container" 5432/tcp >&2 || true
    done < <(docker ps --filter 'ancestor=postgres:16' --format '{{.ID}}' 2>/dev/null)
  fi
  echo 'REFUSED: connected PostgreSQL database or server address does not match the disposable local target.' >&2
  return 2
}
