#!/usr/bin/env bash
# Read-only checks on a running NextLearn installation.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
cfg=${1:?Absolute compose.env path}
origin=${2:?HTTPS origin}
stack=${3:-$here/compose.yml}
[[ "$origin" =~ ^https://[a-zA-Z0-9.-]+$ ]]
[[ -f "$cfg" && -f "$stack" ]]
private=$(dirname "$cfg")
for f in compose db rustfs api; do
  [[ $(stat -c %a "$private/$f.env") = 600 ]] || { echo "Check $f.env permissions";exit 1; }
done
d=(docker)
if (( EUID != 0 ));then d=(sudo docker);fi
dc(){ "${d[@]}" compose --env-file "$cfg" -f "$stack" "$@"; }
dc config --quiet
for name in db api web gateway storage cache;do
  id=$(dc ps -q "$name")
  test -n "$id"
  state=$("${d[@]}" inspect --format '{{.State.Running}} {{if .State.Health}}{{.State.Health.Status}}{{else}}running{{end}}' "$id")
  [[ "$state" = "true healthy" || "$state" = "true running" ]]
  if [[ "$name" != gateway ]]; then
    "${d[@]}" inspect --format '{{json .NetworkSettings.Ports}}' "$id" | python3 -c 'import json,sys; assert all(x["HostIp"] in ("127.0.0.1","::1") for ports in json.load(sys.stdin).values() for x in ports or [])'
  fi
done
dc exec -T api node - "$origin" <<'NODE'
const assert = require("node:assert/strict"), fs = require("node:fs"), env = process.env;
assert.notEqual(process.getuid(),0);
assert.equal(env.NODE_ENV,"production");
assert.equal(env.CORS_ORIGIN,process.argv[2]);
assert.equal(env.S3_ENDPOINT,process.argv[2]);
assert.equal(Buffer.from(env.MASTER_KEY,"base64").length,32);
assert(env.JWT_SECRET.length>=32 && env.JWT_REFRESH_SECRET.length>=32 && env.JWT_SECRET!==env.JWT_REFRESH_SECRET);
assert(new URL(env.DATABASE_URL).username!==new URL(env.LMS_DATABASE_URL).username);
assert(!env.NL_ADMIN_PASSWORD);
for (const path of ["src","test",".env","dist/test"]) assert(!fs.existsSync(path),path);
for (const path of ["dist/scripts/bootstrap-nextlearn.js","dist/workflow/manifest.json","dist/src/storage/workflow-migrations/meta/0000_snapshot.json"]) fs.accessSync(path);
for(const dep of ["sharp","bcryptjs","@repo/shared","@nestjs/core","@workflow/nest"])require(dep);
NODE
dc exec -T db psql -X -U postgres -d nextlearn -At -v ON_ERROR_STOP=1 -c "select count(*) from pg_roles where rolname in ('nl_app','nl_owner') and not (rolsuper or rolcreaterole or rolcreatedb or rolbypassrls)"|grep -qx 2
dc exec -T cache redis-cli ping|grep -qx PONG
bash "$here/check-preview.sh" "$origin"
test "$(curl -sS -H "Origin: $origin" --max-time 12 -o /dev/null -w '%{http_code}' "$origin/api/assistant/availability")" = 401
echo "Deployment checks passed"
df -h .
