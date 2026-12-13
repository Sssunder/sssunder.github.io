#!/usr/bin/env bash
# Run only from a new copy of this folder on a local Docker context.
set -euo pipefail
cd "$(dirname "$0")"
endpoint="$(docker context inspect --format '{{.Endpoints.docker.Host}}')"
case "${DOCKER_HOST:-$endpoint}" in unix://*|npipe://*) : ;; *) echo "Use a local Docker engine only."; exit 2 ;; esac
export COMPOSE_PROJECT_NAME="ops30smoke$$"
dc() { docker compose -f compose.yaml "$@"; }
dc config --quiet
if [[ -n "$(dc ps -aq)" ]]; then echo "Project already exists"; exit 2; fi
trap 'dc down' EXIT
dc up -d --build
url=http://127.0.0.1:18088
status() { curl --noproxy '*' -s --max-time 3 -o /dev/null -w '%{http_code}' "$url/$1"; }
for i in {1..30}; do
    if [[ "$(status live || true)" == 200 ]]; then break; fi
    sleep 1
done
[[ "$(status live)" == 200 && "$(status ready)" == 503 && "$(status report)" == 503 ]]
cid="$(dc ps -q app)"
[[ -n "$cid" ]]
dc exec -T app touch /tmp/ready.flag
[[ "$(status ready)" == 200 && "$(status report)" == 200 && "$(dc ps -q app)" == "$cid" ]]
for i in {1..20}; do
    if [[ "$(docker inspect -f '{{.State.Health.Status}}' "$cid")" == healthy ]]; then break; fi
    sleep 1
done
[[ "$(docker inspect -f '{{.State.Health.Status}}' "$cid")" == healthy ]]
dc logs --no-log-prefix app | grep '"route": "/report"' | tail -n 2
echo 'PASS: live=200 ready=503>200 report=503>200 healthy same_container'
