#!/usr/bin/env bash
# Academy Production V2: deploy immutable Laravel + Next.js digests together.
# No schema migrations, no DB restoration, no change to live Nginx config files.
set -Eeuo pipefail
umask 077
export PATH=/usr/sbin:/usr/bin:/sbin:/bin

readonly R=/opt/academy-staging/release
readonly BASE="$R/compose.production.yml"
readonly UPLOAD="$R/compose.upload.yml"
readonly OVERRIDE="$R/compose.ci.override.yml"
readonly ENV_FILE=/opt/academy/secrets/laravel.release.pending.env
readonly NGINX=academy_nginx_production

log() { printf '[academy-deploy-v2] %s\n' "$*" >&2; }
die() { log "STOP: $*"; exit 1; }

[[ $EUID -eq 0 ]] || die 'Requires root via constrained sudo.'
[[ $# -eq 0 ]] || die 'No CLI arguments accepted.'
for cmd in docker flock mktemp curl grep cp mv install; do
  command -v "$cmd" >/dev/null || die "Missing command: $cmd"
done
[[ -f "$BASE" && -f "$UPLOAD" && -f "$ENV_FILE" ]] || die 'Release configuration missing.'
[[ -f "$R/nginx.backend.conf" ]] || die 'Internal API configuration missing.'
[[ -f /opt/academy/deployment/nginx.launch.conf ]] || die 'Public Nginx config missing.'
[[ -f /opt/academy/deployment/nginx.legacy.conf ]] || die 'Legacy Nginx config missing.'

exec 9>/run/lock/academy-deploy.lock
flock -n 9 || die 'Another Academy deploy holds the lock.'

# Exactly four newline-delimited values, supplied via SSH stdin by GitHub Actions.
IFS= read -r PHP_IMAGE || die 'Missing Laravel digest.'
IFS= read -r NEXT_IMAGE || die 'Missing Next.js digest.'
IFS= read -r GHCR_USER || die 'Missing GHCR user.'
IFS= read -r GHCR_TOKEN || die 'Missing GHCR token.'
[[ "$PHP_IMAGE" =~ ^ghcr\.io/figo05-ai/academy@sha256:[0-9a-f]{64}$ ]] || die 'PHP image must be an immutable approved digest.'
[[ "$NEXT_IMAGE" =~ ^ghcr\.io/figo05-ai/academy-next@sha256:[0-9a-f]{64}$ ]] || die 'Next.js image must be an immutable approved digest.'
[[ "$GHCR_USER" =~ ^[A-Za-z0-9_.-]{1,100}$ ]] || die 'Invalid GHCR username.'
[[ -n "$GHCR_TOKEN" ]] || die 'Empty GHCR token.'

for c in academy_app_release academy_api_release academy_next_release academy_worker_release "$NGINX" academy_db_prod; do
  [[ "$(docker inspect -f '{{.State.Running}}' "$c" 2>/dev/null || true)" == true ]] || die "Container $c is not running. Manual inspection needed."
done
if [[ "$(docker inspect -f '{{.State.Running}}' academy_worker_production 2>/dev/null || true)" == true ]]; then
  die 'Old queue worker is running; would process tasks twice.'
fi

# Production Nginx routing and certificate paths are NOT rewritten by this script.
# The protected CAD browser auth paths must remain exact-match Next BFF proxies.
for file in /opt/academy/deployment/nginx.launch.conf /opt/academy/deployment/nginx.legacy.conf; do
  grep -Fq 'location = /api/v1/sketchup/auth/approve' "$file" || die "Missing SketchUp BFF route in $file"
  grep -Fq 'location = /api/v1/autocad/auth/approve' "$file" || die "Missing AutoCAD BFF route in $file"
done

docker compose version >/dev/null || die 'Docker Compose plugin unavailable.'

WORK="$(mktemp -d "$R/.ci-deploy.XXXXXXXX")"
chmod 700 "$WORK"
DOCKER_CONFIG="$WORK/docker-config"
install -d -m 700 "$DOCKER_CONFIG"
export DOCKER_CONFIG
CHANGED=0
HAD_OVERRIDE=0

OLD_PHP="$(docker inspect -f '{{.Config.Image}}' academy_app_release)"
OLD_WORKER="$(docker inspect -f '{{.Config.Image}}' academy_worker_release)"
OLD_NEXT="$(docker inspect -f '{{.Config.Image}}' academy_next_release)"
for image in "$OLD_PHP" "$OLD_WORKER" "$OLD_NEXT"; do
  docker image inspect "$image" >/dev/null || die "Prior image unavailable locally: $image"
done

if [[ -e "$OVERRIDE" ]]; then
  [[ -f "$OVERRIDE" && ! -L "$OVERRIDE" ]] || die 'Unexpected override file type.'
  cp -p "$OVERRIDE" "$WORK/old-override.yml"
  HAD_OVERRIDE=1
fi

cat > "$WORK/rollback.yml" <<YAML
services:
  laravel:
    image: $OLD_PHP
    pull_policy: never
  worker:
    image: $OLD_WORKER
    pull_policy: never
  next:
    image: $OLD_NEXT
    pull_policy: never
YAML

restore_override() {
  if [[ $HAD_OVERRIDE -eq 1 ]]; then
    cp -p "$WORK/old-override.yml" "$OVERRIDE"
  else
    rm -f -- "$OVERRIDE"
  fi
}

rollback() {
  log 'Rolling back containers to the previous application images.'
  local ok=0
  local previous=(docker compose --project-name academy-release --profile cutover-worker -f "$BASE" -f "$UPLOAD" -f "$WORK/rollback.yml")
  "${previous[@]}" up --pull never -d --no-deps --force-recreate laravel || ok=1
  "${previous[@]}" up --pull never -d --no-deps --force-recreate api || ok=1
  "${previous[@]}" up --pull never -d --no-deps --force-recreate next || ok=1
  docker exec "$NGINX" nginx -t && docker exec "$NGINX" nginx -s reload || ok=1
  "${previous[@]}" up --pull never -d --no-deps --force-recreate worker || ok=1
  restore_override || ok=1
  if [[ $ok -ne 0 ]]; then
    log 'CRITICAL: Rollback did not complete. Manual intervention required.'
  else
    log 'Previous images restored. Production DB and Nginx configs were not modified.'
  fi
}

on_exit() {
  local rc=$?
  trap - EXIT
  set +e
  if [[ $rc -ne 0 && $CHANGED -eq 1 ]]; then
    rollback
  fi
  # Remove the temporary registry login token/credentials, not application data.
  [[ -z "${WORK:-}" ]] || rm -rf -- "$WORK"
  exit "$rc"
}
trap on_exit EXIT

log 'Authenticating to GHCR with temporary Docker credentials.'
printf '%s' "$GHCR_TOKEN" | docker login ghcr.io --username "$GHCR_USER" --password-stdin >/dev/null
unset GHCR_TOKEN

autodeploy=(docker compose --project-name academy-release --profile cutover-worker -f "$BASE" -f "$UPLOAD" -f "$WORK/next-override.yml")

log 'Pulling the two approved immutable images.'
docker pull "$PHP_IMAGE" >/dev/null
docker pull "$NEXT_IMAGE" >/dev/null

# Hard safety gate: schema changes are *manual-only*. No migration is run here.
log 'Verifying new Laravel image has no pending production database migrations.'
if ! docker run --rm --network academy_default \
  --env-file "$ENV_FILE" --security-opt no-new-privileges:true \
  --entrypoint php "$PHP_IMAGE" artisan migrate:status --no-ansi --no-interaction \
  > "$WORK/migrate-status.txt" 2> "$WORK/migrate-errors.txt"; then
  die 'Could not check migrations. No containers changed; inspect securely on VPS.'
fi
if grep -qiE '(^|[[:space:]])Pending([[:space:]]|$)' "$WORK/migrate-status.txt"; then
  die 'New database migrations detected. Use a reviewed, backed-up manual release; auto-deploy aborted.'
fi

cat > "$WORK/next-override.yml" <<YAML
services:
  laravel:
    image: $PHP_IMAGE
    pull_policy: never
  worker:
    image: $PHP_IMAGE
    pull_policy: never
  next:
    image: $NEXT_IMAGE
    pull_policy: never
YAML
chmod 600 "$WORK/next-override.yml"
"${autodeploy[@]}" config --quiet

docker exec "$NGINX" nginx -t >/dev/null

NEW_PHP_ID="$(docker image inspect -f '{{.Id}}' "$PHP_IMAGE")"
NEW_NEXT_ID="$(docker image inspect -f '{{.Id}}' "$NEXT_IMAGE")"
if [[ "$(docker inspect -f '{{.Image}}' academy_app_release)" == "$NEW_PHP_ID" \
   && "$(docker inspect -f '{{.Image}}' academy_next_release)" == "$NEW_NEXT_ID" \
   && "$(docker inspect -f '{{.Image}}' academy_worker_release)" == "$NEW_PHP_ID" ]]; then
  log 'Both images already deployed; no changes needed.'
  exit 0
fi

# Make the desired image references persistent, and keep an exact rollback copy.
CHANGED=1
install -o root -g root -m 600 "$WORK/next-override.yml" "$WORK/next-override.install"
mv -f "$WORK/next-override.install" "$OVERRIDE"
next=(docker compose --project-name academy-release --profile cutover-worker -f "$BASE" -f "$UPLOAD" -f "$OVERRIDE")

log 'Updating Laravel API and Next.js. Brief HTTP 502 responses may occur during the switch.'
"${next[@]}" stop -t 120 worker
"${next[@]}" up --pull never -d --no-deps --force-recreate laravel
"${next[@]}" up --pull never -d --no-deps --force-recreate api
"${next[@]}" up --pull never -d --no-deps --force-recreate next

log 'Checking Laravel, Next.js, and CAD plugin authentication route before public Nginx reload.'
docker exec academy_next_release node -e '
(async()=>{
  for(let i=0;i<30;i++){
    try {const r=await fetch("http://academy_api_release:8080/up",{signal:AbortSignal.timeout(3000)});
      await r.body?.cancel();if(r.status===200)break;
    }catch{}
    if(i===29)throw new Error("Laravel gateway not ready");
    await new Promise(r=>setTimeout(r,1000));
  }
  const tests=[
    ["http://academy_api_release:8080/api/v1/courses/public",200],
    ["http://127.0.0.1:3000/",200],
    ["http://127.0.0.1:3000/signin",200],
    ["http://127.0.0.1:3000/sketchup/authorize",200],
    ["http://127.0.0.1:3000/autocad/authorize",200]
  ];
  for(const [u,status] of tests){
    const r=await fetch(u,{signal:AbortSignal.timeout(10000)});
    await r.body?.cancel();
    if(r.status!==status)throw new Error(`HTTP ${r.status}, expected ${status}: ${u}`);
  }
  console.log("Internal release checks: PASS");
})().catch(e=>{console.error(e.message);process.exitCode=1});'

# Nginx upstream names are resolved at start/reload; refresh after recreating containers.
docker exec "$NGINX" nginx -t >/dev/null
docker exec "$NGINX" nginx -s reload >/dev/null

log 'Checking HTTPS through both existing domain/certificate configurations.'
for domain in landscape-tech-office.com the-technical-office-for-landscaping-works.com; do
  curl --fail --silent --show-error --max-time 15 \
    --retry 3 --retry-delay 1 --retry-connrefused \
    --resolve "$domain:443:127.0.0.1" \
    -o /dev/null "https://$domain/" || die "HTTPS check failed: $domain"
done

"${next[@]}" up --pull never -d --no-deps --force-recreate worker
[[ "$(docker inspect -f '{{.State.Running}}' academy_worker_release)" == true ]] || die 'New queue worker failed to start.'

log 'SUCCESS: Both images deployed with immutable digests. No DB migrations or Nginx file changes.'
