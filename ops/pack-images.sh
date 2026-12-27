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
pnpm --filter=api deploy --legacy --prod --prefer-offline "$work/deps"
mv "$work/deps/node_modules" "$work/api/"
cp -a apps/api/{package.json,version.json,dist} "$work/api/"
rm -rf "$work/api/dist/test"
find "$work/api/dist" -type f \( -name '*.map' -o -name '*.d.ts' -o -name '*.tsbuildinfo' \) -delete
for dir in migrations workflow-migrations; do
  cp -a "apps/api/src/storage/$dir/." "$work/api/dist/src/storage/$dir/"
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
