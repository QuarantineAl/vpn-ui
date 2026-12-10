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

ok() { echo "ok   $1"; }
bad() { echo "FAIL $1"; fail=1; }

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

code() { curl -s -o /dev/null -w '%{http_code}' "$@" || true; }
EMAIL='X-Forwarded-Email: smoke@test'
# SMOKE_BREAK=1 makes one check wrong on purpose, to see that failures are reported.
WANT_PROFILE=ops-laptop
[ -n "${SMOKE_BREAK:-}" ] && WANT_PROFILE=no-such-profile

# Each check records ok or FAIL and the script carries on; the exit code comes at the end.
if [ "$(code "$URL/healthz")" = 200 ]; then ok "/healthz returns 200"; else bad "/healthz returns 200"; fi
if [ "$(code "$URL/")" = 403 ]; then ok "/ without the header returns 403"; else bad "/ without the header returns 403"; fi
if [ "$(code -H "$EMAIL" "$URL/")" = 200 ]; then ok "/ with the header returns 200"; else bad "/ with the header returns 200"; fi

# Capture first, then match: grep -q on a pipe can end curl early and fail under pipefail.
body=$(curl -s -H "$EMAIL" "$URL/" || true)
if grep -q "$WANT_PROFILE" <<<"$body"; then ok "/ lists a canned profile"; else bad "/ lists a canned profile"; fi
headers=$(curl -s -D - -o /dev/null -H "$EMAIL" "$URL/new" || true)
if grep -qi '^cache-control:.*no-store' <<<"$headers"; then ok "/new sends cache-control: no-store"; else bad "/new sends cache-control: no-store"; fi

# The page load above must have asked the engine for the list.
enginelog=$(docker exec "$SIDECAR" cat /run/quarantine-vpn/api.sock.log 2>/dev/null || true)
if grep -q '"op":"list"' <<<"$enginelog"; then ok "engine received a list request"; else bad "engine received a list request"; fi

applogs=$(docker logs "$APP" 2>&1 || true)
if grep -Eq 'EROFS|read-only file system' <<<"$applogs"; then bad "no read-only file system errors in logs"; else ok "no read-only file system errors in logs"; fi

if [ "$fail" -ne 0 ]; then
  echo "--- app logs"; tail -30 <<<"$applogs"
  echo "--- engine log"; echo "$enginelog"
  echo "smoke: FAILED"; exit 1
fi
echo "smoke: all passed"
