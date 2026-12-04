#!/usr/bin/env bash
# Puts a commit of this repository live on the server (the VPS), safely: it is
# built in a folder of its own while the site keeps running, switched to only
# when the build worked, and checked; if the check fails, the copy that ran
# before is started again. See DEPLOY.md, "Another host: automatic deploys".
#
#   bash deploy.sh                deploy the newest commit on main
#   bash deploy.sh <commit>       deploy that commit (GitHub Actions passes the one pushed)
#   bash deploy.sh --setup        once: create the folders, copy the settings and photos
#   bash deploy.sh --rollback     go back to the release before the live one
#
# Everything lives in one folder (MYST_DEPLOY_DIR, default ~/myst-live):
#   repo.git/                   a copy of the repository, fetched from GitHub
#   releases/<time>-<commit>/   one built copy of the site per deploy; the newest few are kept
#   current                     -> the release that is live
#   shared/backend.env          the backend's .env; each release links to it
#   shared/frontend.env.local   the site's .env.local; each release links to it
#   shared/uploads/             uploaded photos (the backend's UPLOAD_DIR)
#
# GitHub Actions sends this script over SSH on standard input. Everything is in
# functions and the only command is the last line, so nothing runs before the
# whole script has arrived.

BASE="${MYST_DEPLOY_DIR:-$HOME/myst-live}"
SHARED="$BASE/shared"
REPO="$BASE/repo.git"
REPO_URL="${MYST_REPO_URL:-https://github.com/GNatroshvili/myst-tattoo.git}"
BRANCH="${MYST_BRANCH:-main}"
# the copy the site ran from before automatic deploys (settings and photos are copied from it once)
OLD_DIR="${MYST_OLD_DIR:-$HOME/myst-tattoo}"
# how many releases to keep, the live one included (each is about 1 GB)
KEEP="${MYST_KEEP_RELEASES:-3}"
APPS=(myst-api myst-web)
API_HEALTH="http://127.0.0.1:5000/api/health"
WEB_PAGE="http://127.0.0.1:3000/en"
PM2_DUMP="${PM2_HOME:-$HOME/.pm2}/dump.pm2"
PM2_BEFORE="$SHARED/pm2-before-auto-deploy.dump"

NEW_RELEASE=""
LIVE_TOUCHED=0

log() { printf '\n==> %s\n' "$*"; }
warn() { printf 'WARNING: %s\n' "$*" >&2; }
die() { printf '\nERROR: %s\n' "$*" >&2; exit 1; }

# pm2 must not inherit the deploy lock (fd 9): a pm2 daemon started from here
# would hold it for as long as it runs.
pm2() { command pm2 "$@" 9>&-; }

need() {
  local cmd
  for cmd in "$@"; do
    command -v "$cmd" >/dev/null 2>&1 || die "'$cmd' is not installed on this server."
  done
}

# The release "current" points at, or nothing.
current_release() {
  if [ -L "$BASE/current" ]; then readlink -f "$BASE/current"; fi
}

# Only one deploy at a time: a second one waits here for the first to finish.
take_lock() {
  mkdir -p "$BASE"
  exec 9>"$BASE/.deploy.lock"
  if ! flock -n 9; then
    log "Another deploy is running; waiting for it to finish"
    flock -w 1800 9 || die "the other deploy did not finish within 30 minutes."
  fi
}

pm2_startup_check() {
  if [ "$(systemctl is-enabled "pm2-$(id -un)" 2>/dev/null)" != "enabled" ]; then
    warn "pm2 is not set to start when the server restarts, so after a reboot the site stays down."
    warn "Fix it once (DEPLOY.md): sudo env PATH=\$PATH:/usr/bin pm2 startup systemd -u $(id -un) --hp $HOME"
  fi
}

# --- one-time setup ---------------------------------------------------------

copy_setting() { # <from> <to>
  if [ -f "$2" ]; then
    echo "  $2 already exists, kept as it is"
  elif [ -f "$1" ]; then
    cp -p "$1" "$2"
    chmod 600 "$2"
    echo "  copied $1 -> $2"
  else
    die "$1 does not exist. Create $2 by hand (see the .env.example next to it in the repository), then run --setup again."
  fi
}

setup() {
  need git tar
  take_lock
  log "Creating $BASE"
  mkdir -p "$BASE/releases" "$SHARED"

  log "Settings (copied; the originals stay where they are)"
  copy_setting "$OLD_DIR/backend/.env" "$SHARED/backend.env"
  copy_setting "$OLD_DIR/frontend/.env.local" "$SHARED/frontend.env.local"
  if grep -Eq '^[[:space:]]*UPLOAD_DIR=' "$SHARED/backend.env"; then
    echo "  note: UPLOAD_DIR in backend.env is not used any more; pm2 sets it to $SHARED/uploads"
  fi

  log "Photos"
  if [ -d "$SHARED/uploads" ]; then
    echo "  $SHARED/uploads already exists, kept as it is ($(find "$SHARED/uploads" -type f | wc -l) files)"
  elif [ -d "$OLD_DIR/backend/uploads" ]; then
    local backup
    backup="$HOME/myst-uploads-backup-$(date +%Y%m%d-%H%M%S).tar.gz"
    tar -czf "$backup" -C "$OLD_DIR/backend" uploads
    echo "  backup of every photo: $backup"
    cp -a "$OLD_DIR/backend/uploads" "$SHARED/uploads"
    local before after
    before=$(find "$OLD_DIR/backend/uploads" -type f | wc -l)
    after=$(find "$SHARED/uploads" -type f | wc -l)
    echo "  copied $before files -> $SHARED/uploads ($after there now)"
    [ "$before" -eq "$after" ] || die "the number of photos does not match; nothing else was changed."
    echo "  the originals stay in $OLD_DIR/backend/uploads"
  else
    mkdir -p "$SHARED/uploads"
    echo "  no photos found in $OLD_DIR/backend/uploads; created an empty $SHARED/uploads"
  fi

  log "Repository copy"
  if [ ! -d "$REPO" ]; then git clone --quiet --bare "$REPO_URL" "$REPO"; fi
  echo "  $REPO"

  pm2_startup_check
  log "Done. The site itself was not changed: it switches to $BASE on the first deploy."
}

# --- deploy ------------------------------------------------------------------

fetch() { # <commit or branch> -> prints the full commit id
  git -C "$REPO" fetch --quiet --prune origin "+refs/heads/$BRANCH:refs/heads/$BRANCH" >&2 \
    || die "could not fetch from GitHub ($REPO_URL)."
  if ! git -C "$REPO" rev-parse -q --verify "$1^{commit}" 2>/dev/null; then
    # a commit that is not on main (a test branch, say)
    git -C "$REPO" fetch --quiet origin "$1" >&2 2>/dev/null || true
    git -C "$REPO" rev-parse -q --verify "$1^{commit}" 2>/dev/null || die "commit '$1' was not found on GitHub."
  fi
}

point_current_at() { # <release>
  ln -sfn "$1" "$BASE/current.new" && mv -Tf "$BASE/current.new" "$BASE/current"
}

start_apps() { # <release>
  local app
  for app in "${APPS[@]}"; do
    pm2 delete "$app" >/dev/null 2>&1 || true
    MYST_SHARED_DIR="$SHARED" pm2 start "$1/deploy/ecosystem.config.cjs" --only "$app" >/dev/null || return 1
  done
}

check_live() { # <commit>
  local i health="" code="" photo
  for i in $(seq 1 45); do
    health=$(curl -sS --max-time 10 "$API_HEALTH" 2>/dev/null || true)
    if [[ $health == *'"db":"connected"'* && $health == *"\"revision\":\"$1\""* ]]; then break; fi
    health=""
    sleep 2
  done
  if [ -z "$health" ]; then
    echo "  backend: $API_HEALTH did not answer with \"db\":\"connected\" and this commit" >&2
    return 1
  fi
  echo "  backend: answers, database connected"

  for i in $(seq 1 30); do
    code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 30 "$WEB_PAGE" || true)
    [ "$code" = 200 ] && break
    sleep 2
  done
  if [ "$code" != 200 ]; then
    echo "  site: $WEB_PAGE answered $code instead of 200" >&2
    return 1
  fi
  echo "  site: $WEB_PAGE answers 200"

  photo=$(find "$SHARED/uploads" -maxdepth 1 -type f -name '*.webp' -printf '%f\n' 2>/dev/null | head -n 1 || true)
  if [ -n "$photo" ]; then
    code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 30 "http://127.0.0.1:3000/uploads/$photo" || true)
    if [ "$code" != 200 ]; then
      echo "  photos: /uploads/$photo answered $code instead of 200" >&2
      return 1
    fi
    echo "  photos: served from $SHARED/uploads"
  fi
}

go_live() { # <release>
  point_current_at "$1" || return 1
  start_apps "$1" || return 1
  check_live "$(cat "$1/REVISION")"
}

show_logs() {
  log "Last lines of the apps' logs"
  local app
  for app in "${APPS[@]}"; do pm2 logs "$app" --lines 25 --nostream 2>&1 || true; done
}

# On a failed install or build, before anything live was touched.
on_exit() {
  local status=$?
  if [ "$status" -ne 0 ] && [ -n "$NEW_RELEASE" ] && [ "$LIVE_TOUCHED" = 0 ]; then
    rm -rf -- "$NEW_RELEASE"
    printf '\nThe deploy stopped before the switch: the live site was not touched.\n' >&2
  fi
}

prune() {
  local live d n=0
  live=$(current_release)
  while IFS= read -r d; do
    n=$((n + 1))
    [ "$n" -le "$KEEP" ] && continue
    [ "$d" = "$live" ] && continue
    [[ $d == "$BASE/releases/"* ]] || continue
    rm -rf -- "$d"
    echo "  removed old release $(basename "$d")"
  done < <(find "$BASE/releases" -mindepth 1 -maxdepth 1 -type d | sort -r)
}

deploy() { # [commit]
  need git node npm pm2 curl flock tar
  [ -f "$SHARED/backend.env" ] && [ -f "$SHARED/frontend.env.local" ] && [ -d "$SHARED/uploads" ] && [ -d "$REPO" ] \
    || die "$BASE is not set up yet. Run once on the server: bash deploy.sh --setup (DEPLOY.md, \"Another host: automatic deploys\")."
  take_lock
  trap on_exit EXIT

  log "Fetching from GitHub"
  local commit previous release
  commit=$(fetch "${1:-$BRANCH}")
  echo "  commit $commit"
  echo "  $(git -C "$REPO" log -1 --format='%s (%an, %ar)' "$commit")"
  previous=$(current_release)

  release="$BASE/releases/$(date -u +%Y%m%d-%H%M%S)-${commit:0:7}"
  NEW_RELEASE="$release"
  log "Unpacking into $release"
  mkdir -p "$release"
  git -C "$REPO" archive "$commit" | tar -x -C "$release"
  printf '%s\n' "$commit" >"$release/REVISION"
  cp "$release/REVISION" "$release/backend/REVISION"
  ln -s "$SHARED/backend.env" "$release/backend/.env"
  ln -s "$SHARED/frontend.env.local" "$release/frontend/.env.local"

  log "Installing the backend's packages"
  (cd "$release/backend" && npm ci --omit=dev --no-audit --no-fund)

  log "Installing the site's packages"
  (cd "$release/frontend" && npm ci --include=dev --no-audit --no-fund)

  log "Building the site (a few minutes; the live site keeps running)"
  if [ -n "$previous" ] && [ -d "$previous/frontend/.next/cache" ]; then
    # the previous build's cache: a faster build, and already-resized images
    mkdir -p "$release/frontend/.next"
    cp -a "$previous/frontend/.next/cache" "$release/frontend/.next/"
  fi
  (cd "$release/frontend" && npm run build)

  log "Switching the live site to the new release"
  LIVE_TOUCHED=1
  if [ -z "$previous" ]; then
    # The first deploy: the site still runs from $OLD_DIR. Remember how pm2
    # ran it, so a failed check can bring it back exactly.
    pm2 save --force >/dev/null
    [ -f "$PM2_BEFORE" ] || cp "$PM2_DUMP" "$PM2_BEFORE"
    # photos uploaded since --setup copied them
    local f
    for f in "$OLD_DIR/backend/uploads"/*; do
      if [ -f "$f" ] && [ ! -e "$SHARED/uploads/${f##*/}" ]; then
        cp -p "$f" "$SHARED/uploads/"
        echo "  copied new photo ${f##*/}"
      fi
    done
  fi
  if go_live "$release"; then
    pm2 save --force >/dev/null
    log "Removing old releases (keeping $KEEP)"
    prune
    pm2_startup_check
    log "Live: $commit"
    return 0
  fi

  show_logs
  if [ -n "$previous" ]; then
    log "The new release failed its check; going back to $previous"
    if go_live "$previous"; then echo "  the previous release is live again"; else warn "the previous release did not pass the check either: look at the logs above."; fi
  else
    log "The new release failed its check; going back to how the site ran before ($OLD_DIR)"
    rm -f "$BASE/current"
    local app
    for app in "${APPS[@]}"; do pm2 delete "$app" >/dev/null 2>&1 || true; done
    cp "$PM2_BEFORE" "$PM2_DUMP"
    pm2 resurrect >/dev/null
    sleep 5
    curl -s -o /dev/null -w '  the old site answers %{http_code}\n' --max-time 30 "$WEB_PAGE" || true
  fi
  pm2 save --force >/dev/null
  rm -rf -- "$release"
  die "commit $commit was NOT deployed: the check failed after the switch (see above)."
}

rollback() {
  need pm2 curl flock
  take_lock
  local live previous
  live=$(current_release)
  [ -n "$live" ] || die "there is no release to go back from."
  previous=$(find "$BASE/releases" -mindepth 1 -maxdepth 1 -type d | sort | awk -v live="$live" '$0 < live' | tail -n 1)
  [ -n "$previous" ] || die "there is no release older than $(basename "$live") to go back to."
  log "Going back from $(basename "$live") to $(basename "$previous")"
  if go_live "$previous"; then
    pm2 save --force >/dev/null
    log "Live: $(cat "$previous/REVISION")"
  else
    show_logs
    log "$(basename "$previous") failed its check; starting $(basename "$live") again"
    go_live "$live" || warn "that did not pass the check either: look at the logs above."
    pm2 save --force >/dev/null
    die "the rollback did not work."
  fi
}

main() {
  set -Eeuo pipefail
  shopt -s inherit_errexit
  exec </dev/null
  case "${1:-}" in
    --setup) setup ;;
    --rollback) rollback ;;
    -h | --help) sed -n '2,20p' "${BASH_SOURCE[0]}" 2>/dev/null || true ;;
    -*) die "unknown option $1 (try --help)" ;;
    *) deploy "${1:-}" ;;
  esac
}

main "$@"
