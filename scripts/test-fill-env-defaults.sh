#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
fixture="$(mktemp)"
trap 'rm -f "$fixture"' EXIT
cat > "$fixture" <<'EOF'
LLM_API_KEY=fixture-model-key
MYSQL_PASSWORD=fixture-db-password
MYSQL_USER=
MYSQL_DSN=
EOF
CAMPUSCLAW_ENV_FILE="$fixture" bash "$ROOT/scripts/fill-env-defaults.sh" >/dev/null
grep -qx 'LLM_API_KEY=fixture-model-key' "$fixture"
grep -qx 'MYSQL_PASSWORD=fixture-db-password' "$fixture"
grep -qx 'MYSQL_USER=campusclaw' "$fixture"
grep -qx 'APP_ENV=local' "$fixture"
grep -qx 'SESSION_SECRET=dev-session-secret' "$fixture"
grep -Fqx 'MYSQL_DSN=campusclaw:campusclaw@tcp(mysql:3306)/campusclaw?parseTime=true&charset=utf8mb4' "$fixture"
cat > "$fixture" <<'EOF'
LLM_API_KEY=fixture-model-key
MYSQL_DSN=campusclaw:campusclaw@tcp(mysql:3306)/campusclaw?parseTime=trueMYSQL_DSN=charset=utf8mb4
EOF
CAMPUSCLAW_ENV_FILE="$fixture" bash "$ROOT/scripts/fill-env-defaults.sh" >/dev/null
grep -qx 'LLM_API_KEY=fixture-model-key' "$fixture"
grep -Fqx 'MYSQL_DSN=campusclaw:campusclaw@tcp(mysql:3306)/campusclaw?parseTime=true&charset=utf8mb4' "$fixture"
echo 'environment initialization regression passed'
