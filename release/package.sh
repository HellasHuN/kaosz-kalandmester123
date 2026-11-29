#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
destination="$(realpath -m "${1:-release/KAOSZ-TESZT-1.0-Windows.zip}")"
stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT
npm run build
cp -r dist "$stage/app"
cp release/INDITAS.txt "$stage/"
CGO_ENABLED=0 GOOS=windows GOARCH=amd64 go build -trimpath -o "$stage/KAOsz-TESZT.exe" release/launcher.go
mkdir -p "$(dirname "$destination")"
temporary="${destination%.zip}.tmp.zip"
(cd "$stage" && zip -q -r "$temporary" .)
mv "$temporary" "$destination"
