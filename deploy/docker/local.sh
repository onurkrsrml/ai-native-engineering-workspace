#!/bin/sh
set -eu
cd "$(dirname "$0")"
umask 077
export TRIAL_HOME="${TRIAL_HOME:-$HOME/.it-inventory/local}"
export TRIAL_PORT="${TRIAL_PORT:-8443}"
export COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-itinventory}"
case "$TRIAL_PORT" in ''|*[!0-9]*) exit 2;; esac
case "$1" in
  up|config)
    mkdir -p "$TRIAL_HOME"
    case "$(uname -s)" in
      Darwin) access=$(stat -f '%u:%Lp' "$TRIAL_HOME") ;;
      Linux) access=$(stat -c '%u:%a' "$TRIAL_HOME") ;;
      *) echo "Dizin izinleri doğrulanamadı." >&2; exit 1 ;;
    esac
    if [ -L "$TRIAL_HOME" ] || [ "$access" != "$(id -u):700" ]; then
      echo "TRIAL_HOME size ait, 0700 izinli gerçek bir dizin olmalıdır." >&2
      exit 1
    fi
    if [ ! -f "$TRIAL_HOME/proxy.env" ]; then
      (
        cd "$TRIAL_HOME"
        mkdir api web db
        openssl rand -hex 32 > db/password
        cp db/password api/password
        openssl req -x509 -newkey rsa:3072 -nodes -days 365 -subj /CN=ITInventoryLocal -keyout ca.key -out ca.crt
        for name in api db web; do
          san="DNS:$name"
          if [ "$name" = web ]; then san="IP:127.0.0.1"; fi
          printf 'subjectAltName=%s\nextendedKeyUsage=serverAuth\n' "$san" > extensions
          openssl req -new -newkey rsa:2048 -nodes -subj "/CN=$name" -keyout "$name/$name.key" -out request.csr
          openssl x509 -req -days 180 -in request.csr -CA ca.crt -CAkey ca.key -CAcreateserial -extfile extensions -out "$name/$name.crt"
          cp ca.crt "$name/"
        done
        # Üst dizin 0700 kalır. Bağlanan alt dizinleri konteyner kullanıcıları okuyabilir.
        chmod 755 api db
        chmod 644 api/* db/*.crt db/password
        printf 'Trial__ProxyKey=%s\n' "$(openssl rand -hex 32)" > proxy.env
      )
    fi
    if [ "${SYNTHETIC_ACCESS_ENABLED:-false}" = true ] && [ ! -f "$TRIAL_HOME/api/synthetic-users" ]; then
      (
        cd "$TRIAL_HOME/api"
        staging=$(mktemp .synthetic-users.XXXXXXXX)
        trap 'unlink "$staging"' EXIT
        for account in 1 2 3 4 5 6; do openssl rand -hex 24; done > "$staging"
        for account in 1 2; do
          key=$(openssl rand -hex 20)
          printf '%s\n' "$key" | tr 'abcdef0189' 'ABCDEFWXYZ'
        done >> "$staging"
        chmod 644 "$staging"
        ln "$staging" synthetic-users
      )
    fi
    if [ "$1" = config ]; then exec docker compose config -q; fi
    exec docker compose up --build -d --wait --wait-timeout 120 ;;
  down) exec docker compose down ;;
  *) echo "Kullanım: local.sh up|down|config" >&2; exit 2 ;;
esac
