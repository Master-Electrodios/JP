#!/usr/bin/env bash
# Isolated CI/dev test. Does not read the project's .env or use any VPS resource.
set -euo pipefail
cd "$(dirname "$0")/.."
export JP_IMAGE=${1:?Pasa la imagen local a comprobar}
prefix="jp-ci-$$-${RANDOM}"
export JP_DB_NETWORK="$prefix-net"
pg="$prefix-pg"
pgpass=$(openssl rand -hex 24); apppass=$(openssl rand -hex 24); adminpass=$(openssl rand -hex 24)
export DATABASE_URL="postgresql://jp_app:$apppass@db-ci:5432/juegospirata"
export ADMIN_EMAIL=operator@example.invalid ADMIN_PASSWORD="$adminpass" SITE_URL=https://juegospirata.com DB_POOL_MAX=4
if [[ ${GITHUB_ACTIONS:-} == true ]]; then
  for s in "$pgpass" "$apppass" "$adminpass"; do echo "::add-mask::$s"; done
fi
compose=(docker compose --env-file /dev/null -p "$prefix" -f docker-compose.yml)
cleanup() {
  # Only this randomly named TEST project's uploads/default network are removed.
  "${compose[@]}" down --volumes >/dev/null 2>&1 || true
  docker rm -f "$pg" >/dev/null 2>&1 || true
  docker network rm "$JP_DB_NETWORK" >/dev/null 2>&1 || true
}
trap cleanup EXIT
"${compose[@]}" config --quiet
docker network create --internal "$JP_DB_NETWORK" >/dev/null
docker run -d --name "$pg" --network "$JP_DB_NETWORK" --network-alias db-ci --tmpfs /var/lib/postgresql:rw,size=512m \
  -e POSTGRES_PASSWORD="$pgpass" postgres:18-alpine >/dev/null
for i in {1..60}; do docker exec "$pg" pg_isready -h 127.0.0.1 -U postgres -q && break; sleep 1; done
docker exec -i -e CI_APP_PASSWORD="$apppass" "$pg" psql -X -U postgres -d postgres -v ON_ERROR_STOP=1 <<'SQL'
\getenv secret CI_APP_PASSWORD
CREATE ROLE jp_app LOGIN PASSWORD :'secret' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS CONNECTION LIMIT 12;
CREATE DATABASE juegospirata OWNER jp_app;
REVOKE ALL ON DATABASE juegospirata FROM PUBLIC;
SQL
start_app() {
  "${compose[@]}" up --no-build --pull never --force-recreate -d jp-web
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
