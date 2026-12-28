#!/usr/bin/env bash
# Build versioned images from the checked-out, tested source on Linux x86_64.
set -euo pipefail
cd "$(dirname "$0")/.."
tag=${1:-$(git rev-parse --short HEAD)}
export BUILD_SOURCEMAPS=false HUSKY=0 NODE_OPTIONS=${NODE_OPTIONS:---max-old-space-size=3400}
python3 ops/check-providers.py
pnpm install --frozen-lockfile
pnpm exec turbo build --filter=api --filter=web --concurrency=1
python3 ops/brand-audit.py --check-web
exec bash ops/pack-images.sh "$tag"
