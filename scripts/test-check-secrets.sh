#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf -- "$TMP"' EXIT
mkdir -p "$TMP/scripts" "$TMP/bin"
cp "$ROOT/scripts/check-secrets.sh" "$TMP/scripts/check-secrets.sh"

run_expected() {
  local expected="$1" label="$2" status=0
  bash "$TMP/scripts/check-secrets.sh" >"$TMP/result" 2>&1 || status=$?
  if [[ "$expected" == pass && "$status" != 0 ]]; then
    echo "FAIL: $label (unexpected exit $status)" >&2
    return 1
  fi
  if [[ "$expected" == fail && "$status" == 0 ]]; then
    echo "FAIL: $label (unexpected success)" >&2
    return 1
  fi
  echo "PASS: $label"
}

printf '%s\n' 'TOKEN="$(parse_login_response)"' >"$TMP/dynamic.sh"
run_expected pass 'runtime token assignment'
rm "$TMP/dynamic.sh"

printf '%s\n' 'Heading anchor: #2121-task-and-capability-coverage-extra-long' >"$TMP/heading.md"
run_expected pass 'long Markdown heading anchor'
rm "$TMP/heading.md"

printf 'API_KEY="%s"\n' "$(printf 'fixture-%024d' 1)" >"$TMP/literal.txt"
run_expected fail 'hard-coded API key'
rm "$TMP/literal.txt"

printf 'TOKEN="%s"\n' "$(printf 'fixture-%024d' 2)" >"$TMP/literal.txt"
run_expected fail 'hard-coded token'
rm "$TMP/literal.txt"

printf '%s%s\n' '-----BEGIN PRIVATE ' 'KEY-----' >"$TMP/literal.txt"
run_expected fail 'private key marker'
rm "$TMP/literal.txt"

printf '%s\n' '#!/usr/bin/env bash' 'exit 2' >"$TMP/bin/rg"
chmod +x "$TMP/bin/rg"
PATH="$TMP/bin:$PATH" run_expected fail 'scanner execution error'
