#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
TRIAL_HOME=$(mktemp -d)
[ -n "$TRIAL_HOME" ] && [ -d "$TRIAL_HOME" ] || exit 1
cleanup() {
  result=$?
  trap - EXIT
  if [ -f "$TRIAL_HOME/proxy.env" ]; then
    docker compose -f deploy/docker/compose.yaml down --volumes --rmi local || result=1
  fi
  rm -rf -- "${TRIAL_HOME:?}"
  exit "$result"
}
trap cleanup EXIT
trap 'exit 1' TERM INT
TRIAL_PORT="$(node -e "const s=require('net').createServer();s.listen(0,'127.0.0.1',()=>{console.log(s.address().port);s.close()})")"
case "$TRIAL_PORT" in ''|*[!0-9]*) exit 1;; esac
[ "$TRIAL_PORT" -ge 1 ] && [ "$TRIAL_PORT" -le 65535 ] || exit 1
export TRIAL_HOME TRIAL_PORT
export COMPOSE_PROJECT_NAME="itperf$$"
deploy/docker/local.sh up
url="https://127.0.0.1:$TRIAL_PORT/api/v1/trial"
curl --cacert "$TRIAL_HOME/ca.crt" --retry 8 --retry-delay 1 --retry-all-errors --max-time 5 -fsS "$url"
# macOS'ta Go sistem güven deposunu kullanır. Geçici CA yalnız bu Linux sürecine verilir.
web=$(docker compose -f deploy/docker/compose.yaml ps -q web)
chmod 644 "$TRIAL_HOME/ca.crt"
docker run --rm --network "container:$web" -i \
  -v "$TRIAL_HOME/ca.crt:/etc/ssl/trial-ca.crt:ro" \
  -e SSL_CERT_FILE=/etc/ssl/trial-ca.crt \
  grafana/k6:2.4.0 run --quiet --no-usage-report -e URL=https://127.0.0.1/api/v1/trial \
  -e TRIAL_HOST="127.0.0.1:$TRIAL_PORT" - < tests/performance/trial.js
