#!/usr/bin/env bash
# Build versioned images from the checked-out, tested source on Linux x86_64.
set -euo pipefail
cd "$(dirname "$0")/.."
tag=${1:-$(git rev-parse --short HEAD)}
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
export HUSKY=0
[[ "$tag" =~ ^[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$ ]] || exit 2
mkdir "$work/base" "$work/api"
if [[ ${NL_USE_LOCAL_RUNTIME:-0} != 1 ]]; then
  docker build -t nextlearn-runtime:24 -f ops/api-runtime.Dockerfile "$work/base"
fi
pnpm --filter=api deploy --legacy --prod "${NL_DEPLOY_MODE:---prefer-offline}" "$work/deps"
for sdk in content-marketplace-sdk guide-sdk competencies-sdk phishing-simulation-sdk; do
  if [[ -e "$work/deps/node_modules/@mentingo/$sdk" ]]; then
    echo "Unexpected runtime dependency: $sdk" >&2
    exit 1
  fi
done
# Only the ORM and its runtime migrator belong in the published image.
test ! -e "$work/deps/node_modules/drizzle-kit"
test -f "$work/deps/node_modules/drizzle-orm/postgres-js/migrator.js"
mv "$work/deps/node_modules" "$work/api/"
# Drop the duplicate source and build tree before Docker stages the runtime layers.
rm -rf -- "$work/deps"
cp -a apps/api/{package.json,version.json,dist} "$work/api/"
# Only ship runtime code and the guarded first-admin entry point.
test -s "$work/api/dist/scripts/bootstrap-nextlearn.js"
test -s apps/web/build/client/index.html
rm -rf "$work/api/dist/test" "$work/api/node_modules/pdf-parse/test"
find "$work/api/dist/scripts" -type f ! -name bootstrap-nextlearn.js -delete
rm -f "$work/api/dist/"{jest.config,drizzle.config,drizzle.migrator.config}.js
find "$work/api/node_modules" -type f \( -name '*.js.map' -o -name '*.mjs.map' -o -name '*.cjs.map' \) -delete
find "$work/api/dist" -type f \( -name '*.map' -o -name '*.d.ts' -o -name '*.tsbuildinfo' \) -delete
for dir in migrations workflow-migrations; do
  # Drizzle reads SQL and the journal. Schema snapshots are for development.
  target="$work/api/dist/src/storage/$dir"
  rm -rf "$target"
  mkdir -p "$target/meta"
  cp "apps/api/src/storage/$dir/"*.sql "$target/"
  cp "apps/api/src/storage/$dir/meta/_journal.json" "$target/meta/"
  if [[ "$dir" == workflow-migrations ]]; then
    cp "apps/api/src/storage/$dir/meta/0000_snapshot.json" "$target/meta/"
  fi
  node -e 'const fs=require("node:fs"),root=process.argv[1]; for(const {tag} of JSON.parse(fs.readFileSync(root+"/meta/_journal.json")).entries) fs.accessSync(root+"/"+tag+".sql")' "$target"
  test -s "$work/api/dist/src/storage/$dir/meta/_journal.json"
done
test -s "$work/api/dist/src/main.js"
test -s "$work/api/dist/workflow/manifest.json"
test ! -f "$work/api/.env"
docker build -t "nextlearn-api:$tag" -f ops/api-app.Dockerfile "$work/api"
mkdir "$work/ui"
cp -a apps/web/build/client "$work/ui/web"
find "$work/ui/web" -name '*.map' -delete
cp ops/nginx.conf "$work/ui/"
docker build -t "nextlearn-web:$tag" -f ops/web-runtime.Dockerfile "$work/ui"
