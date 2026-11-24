#!/usr/bin/env bash
# Tira a foto do esquema do banco LOCAL (supabase start / db start) no mesmo formato da foto de produção.
# Uso: scripts/banco/foto-local.sh > foto-local.json
set -euo pipefail
URL="${BANCO_LOCAL_URL:-postgresql://postgres:postgres@127.0.0.1:54322/postgres}"
DIR="$(cd "$(dirname "$0")/../.." && pwd)"
SQL="$(cat "$DIR/supabase/schema/extrair.sql")"
psql "$URL" -X -q -t -A -v ON_ERROR_STOP=1 -c "select coalesce(json_agg(f), '[]') from (${SQL%;}) f"
