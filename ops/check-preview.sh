#!/usr/bin/env bash
set -euo pipefail
origin=${1:-https://nextlearn.portablepowerbank.ir}
curl -fsS --max-time 15 "$origin/api/healthcheck" | python3 -c 'import json,sys; assert json.load(sys.stdin)["status"]=="ok"'
curl -fsS --max-time 15 -H "Origin: $origin" "$origin/api/settings/global" | python3 -c 'import json,sys; assert isinstance(json.load(sys.stdin),dict)'
curl -fsS --max-time 15 "$origin/" | grep -i '<html' >/dev/null
test "$(curl -sS --max-time 15 -o /dev/null -w '%{http_code}' "$origin/nextlearn-media/")" = 403
printf '%s\n' "Preview checks passed"
