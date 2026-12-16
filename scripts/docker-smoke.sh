#!/usr/bin/env bash
# Builds the production image and verifies it end to end against a running container.
#
#   scripts/docker-smoke.sh            build, run, test, stop
#   IMAGE=my:tag SKIP_BUILD=1 scripts/docker-smoke.sh   test an image that already exists
#
# Requires: docker, curl, node. Exits non-zero on the first failed check.
set -uo pipefail

IMAGE="${IMAGE:-nextjs-typescript-architecture:smoke}"
NAME="${NAME:-nta-smoke-$$}"
PORT="${PORT:-3300}"
BASE="http://127.0.0.1:${PORT}"
FAILED=0
PASSED=0

pass() { PASSED=$((PASSED + 1)); printf '  ok   %s\n' "$1"; }
fail() { FAILED=$((FAILED + 1)); printf '  FAIL %s\n' "$1"; }
check() { # check "description" command...
  local description="$1"; shift
  if "$@" >/dev/null 2>&1; then pass "$description"; else fail "$description"; fi
}
status_of() { curl -s -o /dev/null -w '%{http_code}' "$@"; }
json_get() { # json_get '<js expression on parsed body `b`>' url
  curl -s "$2" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const b=JSON.parse(s);process.stdout.write(String($1))})"
}

cleanup() { docker rm -f "$NAME" >/dev/null 2>&1 || true; }
trap cleanup EXIT

if [ -z "${SKIP_BUILD:-}" ]; then
  echo "== Building $IMAGE"
  docker build --quiet -t "$IMAGE" . >/dev/null || { echo "docker build failed"; exit 1; }
fi

echo "== Starting container (hardened profile: read-only fs, no capabilities, no-new-privileges)"
# Deliberately no --init: Node runs as PID 1, which is the stricter case for signal handling.
docker run -d --name "$NAME" -p "127.0.0.1:${PORT}:3000" \
  --read-only --tmpfs /tmp --tmpfs /app/.next/cache:uid=10001,gid=10001 --cap-drop ALL --security-opt no-new-privileges:true \
  --pids-limit 200 --memory 512m "$IMAGE" >/dev/null || { echo "docker run failed"; exit 1; }

echo "== Health and readiness"
healthy=""
for _ in $(seq 1 60); do
  state="$(docker inspect --format '{{.State.Health.Status}}' "$NAME" 2>/dev/null || echo none)"
  [ "$state" = "healthy" ] && { healthy=1; break; }
  [ "$(docker inspect --format '{{.State.Running}}' "$NAME")" = "true" ] || break
  sleep 2
done
if [ -n "$healthy" ]; then pass "container reports healthy (Docker HEALTHCHECK)"; else fail "container did not become healthy"; docker logs "$NAME" 2>&1 | tail -20; fi
check "GET /api/health -> 200 {status: ok}" test "$(json_get 'b.status' "$BASE/api/health")" = "ok"

echo "== Pages and assets"
for path in / /architecture /components /tasks /robots.txt /icon.svg; do
  check "GET $path -> 200" test "$(status_of "$BASE$path")" = "200"
done
check "unknown route -> 404" test "$(status_of "$BASE/definitely-not-a-page")" = "404"
check "image optimiser endpoint is disabled" test "$(status_of "$BASE/_next/image?url=%2Ficon.svg&w=64&q=75")" != "200"
ASSET="$(curl -s "$BASE/" | grep -oE '/_next/static/[^"]+\.js' | head -1)"
check "static JS asset is served (200)" test "$(status_of "$BASE$ASSET")" = "200"
check "static asset is immutable-cached" bash -c "curl -sI '$BASE$ASSET' | grep -iq 'cache-control:.*immutable'"
check "home page content is rendered" bash -c "curl -s '$BASE/' | grep -q 'Modular Next.js architecture'"
check "/tasks server-renders task rows" bash -c "curl -s '$BASE/tasks?q=accessibility' | grep -q 'Review accessibility notes'"

echo "== Security headers"
HEADERS="$(curl -sI "$BASE/")"
for header in 'content-security-policy' 'x-content-type-options: nosniff' 'x-frame-options: deny' 'strict-transport-security'; do
  check "header present: $header" bash -c "printf '%s' \"\$0\" | grep -iq '$header'" "$HEADERS"
done
check "no X-Powered-By banner" bash -c "! printf '%s' \"\$0\" | grep -iq 'x-powered-by'" "$HEADERS"
check "no CORS headers (same-origin only)" bash -c "! printf '%s' \"\$0\" | grep -iq 'access-control-allow'" "$HEADERS"

echo "== API lifecycle"
check "GET /api/tasks -> 18 seeded tasks" test "$(json_get 'b.total' "$BASE/api/tasks")" = "18"
CREATED="$(curl -s -X POST "$BASE/api/tasks" -H 'Content-Type: application/json' \
  -d '{"title":"Smoke test task","description":"","status":"todo","priority":"low"}')"
ID="$(printf '%s' "$CREATED" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>process.stdout.write(JSON.parse(s).id||''))")"
check "POST creates a task (id returned)" test -n "$ID"
check "GET /api/tasks/:id -> 200" test "$(status_of "$BASE/api/tasks/$ID")" = "200"
check "PATCH updates status" test "$(curl -s -X PATCH "$BASE/api/tasks/$ID" -H 'Content-Type: application/json' -d '{"status":"done"}' | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>process.stdout.write(JSON.parse(s).status))")" = "done"
check "DELETE -> 204" test "$(status_of -X DELETE "$BASE/api/tasks/$ID")" = "204"
check "deleted task -> 404" test "$(status_of "$BASE/api/tasks/$ID")" = "404"
check "invalid payload -> 422" test "$(status_of -X POST "$BASE/api/tasks" -H 'Content-Type: application/json' -d '{"title":"x"}')" = "422"
check "malformed JSON -> 400" test "$(status_of -X POST "$BASE/api/tasks" -H 'Content-Type: application/json' -d '{nope')" = "400"
check "wrong content type -> 415" test "$(status_of -X POST "$BASE/api/tasks" -H 'Content-Type: text/plain' -d 'x')" = "415"
check "cross-site mutation -> 403" test "$(status_of -X POST "$BASE/api/tasks" -H 'Content-Type: application/json' -H 'Sec-Fetch-Site: cross-site' -d '{"title":"abc","description":"","status":"todo","priority":"low"}')" = "403"
head -c 200000 /dev/zero | tr '\0' 'a' > /tmp/nta-big.txt
check "chunked body without Content-Length, over the limit -> 413" test "$(status_of -X POST "$BASE/api/tasks" -H 'Content-Type: application/json' -H 'Transfer-Encoding: chunked' --data-binary @/tmp/nta-big.txt)" = "413"
rm -f /tmp/nta-big.txt
check "server survived the oversized body" test "$(status_of "$BASE/api/health")" = "200"

echo "== Runtime hardening"
check "image declares a non-root user" test "$(docker inspect --format '{{.Config.User}}' "$IMAGE")" = "10001:10001"
check "PID 1 runs as uid 10001 (not root)" bash -c "docker exec '$NAME' sh -c \"grep '^Uid:' /proc/1/status\" | grep -q '10001'"
check "application files are not writable by the app user" bash -c "! docker exec '$NAME' sh -c 'touch /app/server.js' 2>/dev/null"
check "root filesystem is read-only" bash -c "! docker exec '$NAME' sh -c 'touch /etc/probe' 2>/dev/null"
check "no sharp/libvips native binaries in the image" bash -c "[ -z \"\$(docker exec '$NAME' sh -c \"find / -xdev \\( -iname '*libvips*' -o -iname 'sharp-*.node' \\) 2>/dev/null | head -1\")\" ]"
check "no npm or package manager in the runtime image" bash -c "! docker exec '$NAME' sh -c 'command -v npm || command -v pnpm || command -v yarn' >/dev/null 2>&1"
check "no .env files in the image" bash -c "[ -z \"\$(docker exec '$NAME' sh -c \"find /app -name '.env*' 2>/dev/null | head -1\")\" ]"
check "no source maps in the image" bash -c "[ -z \"\$(docker exec '$NAME' sh -c \"find /app/.next/static -name '*.map' 2>/dev/null | head -1\")\" ]"

echo "== Graceful shutdown"
# A request whose body is uploaded slowly (about 5 s) is still in flight when the stop
# signal arrives. A graceful server finishes it; an abrupt one cuts the connection.
rm -f /tmp/nta-inflight.out
curl -s -o /tmp/nta-inflight.out -w '%{http_code}' --limit-rate 20 -X POST "$BASE/api/tasks" \
  -H 'Content-Type: application/json' \
  -d '{"title":"In flight during shutdown","description":"","status":"todo","priority":"low"}' > /tmp/nta-inflight.code &
CURL_PID=$!
sleep 1.5
START=$(date +%s)
docker stop -t 20 "$NAME" >/dev/null 2>&1
ELAPSED=$(( $(date +%s) - START ))
wait "$CURL_PID" 2>/dev/null
EXIT_CODE="$(docker inspect --format '{{.State.ExitCode}}' "$NAME")"
check "in-flight request completed during shutdown (HTTP $(cat /tmp/nta-inflight.code 2>/dev/null))" test "$(cat /tmp/nta-inflight.code 2>/dev/null)" = "201"
check "in-flight response body is intact" grep -q 'In flight during shutdown' /tmp/nta-inflight.out
check "stopped within the grace period (took ${ELAPSED}s, limit 20s)" test "$ELAPSED" -lt 20
check "clean exit code 0 (got ${EXIT_CODE}; 143/137 would mean it was signalled or killed)" test "$EXIT_CODE" = "0"
check "shutdown was handled by the entrypoint (logged)" bash -c "docker logs '$NAME' 2>&1 | grep -q 'shutdown. SIGTERM received'"
check "shutdown completed (drained, or event loop empty)" bash -c "docker logs '$NAME' 2>&1 | grep -qE 'shutdown. (drained|event loop empty)'"
if docker logs "$NAME" 2>&1 | grep -iE 'error|unhandled|uncaught' >/tmp/nta-errors.txt; then
  fail "no errors in the container log"; sed 's/^/        log: /' /tmp/nta-errors.txt
else
  pass "no errors in the container log"
fi
rm -f /tmp/nta-errors.txt
rm -f /tmp/nta-inflight.out /tmp/nta-inflight.code

echo
echo "Result: ${PASSED} passed, ${FAILED} failed"
[ "$FAILED" -eq 0 ]
