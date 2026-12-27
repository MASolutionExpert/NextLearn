#!/usr/bin/env bash
# Put the kit on a separate filesystem if build-host space is limited.
set -euo pipefail
umask 077
tag=${1:?release tag}
dest=${2:?new absolute directory}
[[ "$tag" =~ ^[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$ && "$dest" == /* ]]
cd "$(dirname "$0")"
d=(docker)
if (( EUID != 0 ));then d=(sudo docker);fi
images=("nextlearn-api:$tag" "nextlearn-web:$tag")
"${d[@]}" image inspect "${images[@]}" --format '{{.Id}}'
mkdir -m 700 -- "$dest"
cp install.py check-preview.sh verify-release.sh Caddyfile compose.yml ../LICENSE "$dest/"
printf '%s\n' "$tag" > "$dest/TAG"
cd "$dest"
"${d[@]}" image save "${images[@]}" |gzip -1 > images.tar.gz.part
gzip -t images.tar.gz.part
mv images.tar.gz.part images.tar.gz
sha256sum TAG images.tar.gz Caddyfile compose.yml install.py check-preview.sh verify-release.sh LICENSE > SHA256SUMS
