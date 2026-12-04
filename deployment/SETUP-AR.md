# Academy Laravel + Next.js CI/CD v2

**Current production:** Laravel PHP-FPM 8.5 + `academy_api_release:8080` + Next.js 16 on network `academy_default`. Live public Nginx serves TWO domains, and has manually reviewed plugin/license routes.

## Files to commit in `figo05-ai/Academy`

- `.github/workflows/ci.yml` — the complete replacement for the old workflow.
- `docker/next/Dockerfile` — build Next.js standalone on Node 22 with production rewrites baked in.
- `templet/next.config.ts` — preserves existing project settings and enables `output: "standalone"`.
- `templet/.dockerignore` — excludes secrets, host dependencies and temporary artifacts.
- `deployment/academy-deploy-v2.sh` — new protected deployment script, **not the legacy `academy-deploy.sh`**.
- `deployment/academydeploy-v2.sudoers` — grants only the new zero-argument script to `academydeploy`.

## 1. First commit and CI (no live deployment)

Keep GitHub repository variable `CONTABO_DEPLOY_ENABLED=false` while preparing. Commit these files on a branch, open a PR, and wait for successful checks. Merge only after review. The workflow on `main` will build, scan and publish two immutable images to GitHub Container Registry (`academy` and `academy-next`). With the flag false the deploy job is skipped.

On local workstation from a checkout of `figo05-ai/Academy`, copy the files from this package into their same paths. For example, if the archive is extracted at `/tmp/academy-cicd-v2`, run:

```bash
rsync -av /tmp/academy-cicd-v2/ ./
git diff --check
bash -n deployment/academy-deploy-v2.sh
git status --short
git add .github/workflows/ci.yml docker/next/Dockerfile templet/next.config.ts templet/.dockerignore deployment/academy-deploy-v2.sh deployment/academydeploy-v2.sudoers
git commit -m 'ci: deploy immutable Laravel and Next.js images together'
git push -u origin HEAD
```

If CI fails, fix the *specific failure* before enabling deploy. The new images have not yet been tested on the live server: passing the existing manual-cutover tests does not prove these freshly built images are compatible.

## 2. Install restricted script on Contabo (one-time)

After reviewing and merging the script, upload both `deployment/academy-deploy-v2.sh` and `deployment/academydeploy-v2.sudoers` to `/root/` on Contabo (e.g. `scp` from your workstation). Then, **on the VPS as root**:

```bash
install -o root -g root -m 0750 /root/academy-deploy-v2.sh /usr/local/sbin/academy-deploy-v2.sh
install -o root -g root -m 0440 /root/academydeploy-v2.sudoers /etc/sudoers.d/academydeploy-v2
visudo -cf /etc/sudoers.d/academydeploy-v2
sudo -l -U academydeploy
```

Do not remove/overwrite the old deploy script until the new pipeline is proven. Keep `CONTABO_DEPLOY_ENABLED=false` during setup. Ensure the GitHub SSH secret `CONTABO_USERNAME` identifies an account with the new sudo rule (this example is for `academydeploy`). The existing `CONTABO_HOST`, `CONTABO_SSH_KEY`, `CONTABO_KNOWN_HOSTS`, and optional port settings stay as before. Check that new GHCR package `academy-next` is accessible with the Actions token and that the VPS can pull it using the token supplied from Actions.

## 3. Safety checks before enabling live deploy

- Existing `academy_app_release`, `academy_api_release`, `academy_next_release`, `academy_worker_release`, `academy_nginx_production`, and `academy_db_prod` must be running; `academy_worker_production` must be stopped.
- Files `/opt/academy-staging/release/compose.production.yml`, `compose.upload.yml`, `nginx.backend.conf`, `/opt/academy/secrets/laravel.release.pending.env` must remain available and protected. The `academy_default` network must exist.
- **Check real browser sign-in and CAD license flows**. HTTP-200 of the home page isn't an authentication test.
- Make sure automated DB/storage backups are monitored and an off-server backup exists. Each automated release uses the existing schema and **refuses new pending migrations**.
- Both public domain Nginx configs must contain the explicit Next.js BFF exceptions for `/api/v1/sketchup/auth/approve` and `/api/v1/autocad/auth/approve`.
- Plan a short service interruption; this procedure recreates containers in place (not blue/green), so clients may briefly encounter HTTP 502.

## 4. Activation

Once both images are green in CI, the server script is installed and reviewed, and browser/plugin acceptance is successful, set GitHub repository variable `CONTABO_DEPLOY_ENABLED` to `true`. **Only future pushes to `main` deploy**; `workflow_dispatch` and PR builds do not deploy. Each deploy acquires the existing deployment lock, pulls and verifies image references, refuses new DB migrations, updates both services, checks internal health and both TLS sites, and attempts image rollback if a step fails. Production DB schema is never changed by this script. Any future migration requires a separate maintenance window, backup, rehearsal, and manual cutover.

## Rollback limitations

The new script attempts to restore the previous Laravel/Next.js image references and restart the worker if the release fails. This does **not** roll back database content, user writes, external S3 effects, or any incompatible behavior introduced by code. Use code changes backward-compatible with the existing schema for automatic deployment. Live configuration files, plugin installations, certs, database containers and storage volumes are never removed by the script.

## Content handover still separate

The 11 courses and 52 topics are **not** imported by this workflow. Obtain the reviewed backend import and perform it as a separate controlled content operation.
