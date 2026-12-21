#!/usr/bin/env bash
# Build versioned images from the checked-out, tested source on Linux x86_64.
set -euo pipefail
cd "$(dirname "$0")/.."
tag=${1:-$(git rev-parse --short HEAD)}
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
export BUILD_SOURCEMAPS=false HUSKY=0 NODE_OPTIONS=${NODE_OPTIONS:---max-old-space-size=3400}
pnpm install --frozen-lockfile
pnpm exec turbo build --filter=api --filter=web --concurrency=1
pnpm --filter=api deploy --legacy --prod --prefer-offline "$work/api"
cp -a apps/api/dist/workflow "$work/api/dist/"
test -s "$work/api/dist/src/main.js"
test -s "$work/api/dist/workflow/manifest.json"
test ! -f "$work/api/.env"
docker build -t "nextlearn-api:$tag" -f ops/api-runtime.Dockerfile "$work"
mkdir "$work/ui"
cp -a apps/web/build/client "$work/ui/web"
find "$work/ui/web" -name '*.map' -delete
cp ops/nginx.conf "$work/ui/"
docker build -t "nextlearn-web:$tag" -f ops/web-runtime.Dockerfile "$work/ui"
