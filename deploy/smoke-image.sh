#!/usr/bin/env bash
# Isolated CI/dev test. Does not read the project's .env or use any VPS resource.
set -euo pipefail
cd "$(dirname "$0")/.."
export JP_IMAGE=${1:?Pasa la imagen local a comprobar}
prefix="jp-ci-$$-${RANDOM}"
pgpass=$(openssl rand -hex 24); adminpass=$(openssl rand -hex 24)
export PG_PASSWORD="$pgpass"
export ADMIN_EMAIL=operator@example.invalid ADMIN_PASSWORD="$adminpass" SITE_URL=https://juegospirata.com DB_POOL_MAX=4
if [[ ${GITHUB_ACTIONS:-} == true ]]; then
  for s in "$pgpass" "$adminpass"; do echo "::add-mask::$s"; done
fi
compose=(docker compose --env-file /dev/null -p "$prefix" -f docker-compose.yml)
cleanup() {
  # Only this randomly named TEST project's containers/volumes/network are removed.
  "${compose[@]}" down --volumes >/dev/null 2>&1 || true
}
trap cleanup EXIT
"${compose[@]}" config --quiet
start_app() {
  "${compose[@]}" up --no-build --force-recreate -d jp-web
  web=$("${compose[@]}" ps -q jp-web)
  for i in {1..60}; do
    if docker exec "$web" node deploy/healthcheck.mjs >/dev/null 2>&1; then return; fi
    sleep 1
  done
  "${compose[@]}" logs --tail 25 jp-web; return 1
}
start_app
test "$(docker exec "$web" id -u)" != 0
upload=$(docker exec -i -e TEST_ADMIN_PASSWORD="$adminpass" "$web" node --input-type=module - < deploy/smoke-requests.mjs)
export ADMIN_EMAIL='' ADMIN_PASSWORD=''
start_app # no bootstrap password on subsequent deployments
docker exec -e TEST_UPLOAD="$upload" "$web" node --input-type=module -e '
const r=await fetch("http://127.0.0.1:3000"+process.env.TEST_UPLOAD);
if(!r.ok || r.headers.get("content-type")!=="image/png") process.exit(1);'
echo 'OK: Compose, PostgreSQL 18, standalone, admin, pago pendiente, aprobación única y subidas persistentes.'
