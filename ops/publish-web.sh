#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
test -s apps/web/build/client/index.html
base=/var/www/nextlearn
sudo install -d -m755 "$base"
release=$(sudo mktemp -d "$base/web.XXXXXXXX")
sudo cp -R apps/web/build/client/. "$release/"
sudo find "$release" -name '*.map' -delete
sudo chmod -R a+rX "$release"
sudo ln -s "$release" "$release.link"
sudo mv -Tf "$release.link" "$base/current"
