#!/usr/bin/env bash
# Runs the image the way core does (read-only, no caps, joined to the socket's
# group) against a fake engine, then checks the main behaviours.
# Usage: scripts/smoke.sh <image>
# The fake engine runs in a sidecar container that shares a docker volume at
# /run/quarantine-vpn, like production. That works the same on macOS and Linux
# (a host unix socket can't be shared into Docker Desktop).
set -euo pipefail

IMAGE=${1:?usage: smoke.sh <image>}
ROOT=$(cd "$(dirname "$0")/.." && pwd)
NODE_IMAGE=node:26.13.1-alpine
SUFFIX=$$
VOL=vpn-ui-smoke-$SUFFIX
SIDECAR=vpn-ui-smoke-engine-$SUFFIX
APP=vpn-ui-smoke-app-$SUFFIX
URL=http://127.0.0.1:18080
fail=0

cleanup() {
  docker rm -f "$APP" "$SIDECAR" >/dev/null 2>&1 || true
  docker volume rm "$VOL" >/dev/null 2>&1 || true
}
trap cleanup EXIT

check() { # check <description> <status: 0 = ok>
  if [ "$2" -eq 0 ]; then echo "ok   $1"; else echo "FAIL $1"; fail=1; fi
}

docker volume create "$VOL" >/dev/null
docker run -d --name "$SIDECAR" \
  -v "$VOL":/run/quarantine-vpn \
  -v "$ROOT/scripts":/fake/scripts:ro -v "$ROOT/tests/helpers":/fake/tests/helpers:ro \
  "$NODE_IMAGE" node /fake/scripts/fake-vpn-api.mjs /run/quarantine-vpn/api.sock >/dev/null

# Wait for the socket, then give it the group the engine would: 64700, mode 660.
for _ in $(seq 1 50); do
  docker exec "$SIDECAR" test -S /run/quarantine-vpn/api.sock 2>/dev/null && break
  sleep 0.2
done
docker exec "$SIDECAR" chown 0:64700 /run/quarantine-vpn/api.sock
docker exec "$SIDECAR" chmod 660 /run/quarantine-vpn/api.sock
GID=$(docker exec "$SIDECAR" sh -c 'stat -c %g /run/quarantine-vpn/api.sock')

docker run -d --name "$APP" \
  --read-only --cap-drop ALL --security-opt no-new-privileges \
  --group-add "$GID" \
  -v "$VOL":/run/quarantine-vpn \
  -p 127.0.0.1:18080:8080 \
  "$IMAGE" >/dev/null

for _ in $(seq 1 50); do
  curl -fs -o /dev/null "$URL/healthz" 2>/dev/null && break
  sleep 0.2
done

code() { curl -s -o /dev/null -w '%{http_code}' "$@"; }
EMAIL='X-Forwarded-Email: smoke@test'

[ "$(code "$URL/healthz")" = 200 ]; check "/healthz returns 200" $?
[ "$(code "$URL/")" = 403 ]; check "/ without the header returns 403" $?
[ "$(code -H "$EMAIL" "$URL/")" = 200 ]; check "/ with the header returns 200" $?
curl -s -H "$EMAIL" "$URL/" | grep -q 'ops-laptop'; check "/ lists a canned profile" $?
curl -s -D - -o /dev/null -H "$EMAIL" "$URL/new" | grep -qi '^cache-control:.*no-store'; check "/new sends cache-control: no-store" $?
docker exec "$SIDECAR" grep -q '"op":"list"' /run/quarantine-vpn/api.sock.log; check "engine received the list request" $?
if docker logs "$APP" 2>&1 | grep -Eq 'EROFS|read-only file system'; then check "no read-only file system errors in logs" 1; else check "no read-only file system errors in logs" 0; fi

if [ "$fail" -ne 0 ]; then
  echo "--- app logs"; docker logs "$APP" 2>&1 | tail -30
  echo "smoke: FAILED"; exit 1
fi
echo "smoke: all passed"
