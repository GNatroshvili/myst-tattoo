#!/usr/bin/env bash
# Exercises deploy/deploy.sh against a tiny fake site (deploy/test/fixture):
# the first move from the hand-made setup, a failed build, a release that
# crashes, --rollback, two deploys at once and a pm2 restart. Runs on a
# throwaway Linux machine (.github/workflows/deploy-test.yml); it uses
# ports 3000 and 5000 and a home folder of its own.
set -uo pipefail
WORK=$(cd "$(dirname "$0")/../.." && pwd)
T=$(mktemp -d)
export HOME="$T/home" MYST_REPO_URL="$T/repo.git"
mkdir -p "$HOME"
npm install --silent --prefix "$T/pm2" pm2 >/dev/null 2>&1 || { echo "pm2 install failed"; exit 1; }
export PATH="$T/pm2/node_modules/.bin:$PATH"
pass=0; fail=0; failed=()
ok() { echo "PASS: $*"; pass=$((pass+1)); }
bad() { echo "::error::FAIL: $*"; fail=$((fail+1)); failed+=("$*"); }
expect() { local what=$1; shift; if "$@"; then ok "$what"; else bad "$what"; fi; }
D() { bash -s -- "$@" < "$WORK/deploy/deploy.sh"; }
health() { curl -s http://127.0.0.1:5000/api/health; }
rev_live() { health | sed -n 's/.*"revision":"\([^"]*\)".*/\1/p'; }

git config --global user.email t@t; git config --global user.name t; git config --global init.defaultBranch main
mkdir -p "$T/src/deploy" && cp -r "$WORK/deploy/test/fixture/." "$T/src/" && cp "$WORK/deploy/ecosystem.config.cjs" "$T/src/deploy/"
cd "$T/src" && printf 'node_modules/\n.next/\n' > .gitignore
(cd backend && npm install --package-lock-only >/dev/null) && (cd frontend && npm install --package-lock-only >/dev/null)
git init -q && git add -A && git commit -qm v1
git clone -q --bare "$T/src" "$T/repo.git" && git -C "$T/repo.git" config uploadpack.allowAnySHA1InWant true
git remote add origin "$T/repo.git"
commit() { git -C "$T/src" add -A && git -C "$T/src" commit -qm "$1" && git -C "$T/src" push -q origin HEAD:main && git -C "$T/src" rev-parse HEAD; }

echo "=== the hand-made setup, as on the VPS today"
git clone -q "$T/repo.git" ~/myst-tattoo
echo DB=ok > ~/myst-tattoo/backend/.env
echo SITE_URL=https://x > ~/myst-tattoo/frontend/.env.local
mkdir -p ~/myst-tattoo/backend/uploads && for f in a b c; do echo "$f" > ~/myst-tattoo/backend/uploads/$f.webp; done
(cd ~/myst-tattoo/frontend && npm ci >/dev/null && npm run build >/dev/null)
(cd ~/myst-tattoo/backend && pm2 start src/server.js --name myst-api >/dev/null)
(cd ~/myst-tattoo/frontend && pm2 start node_modules/next/dist/bin/next --name myst-web -- start -H 127.0.0.1 -p 3000 >/dev/null)
pm2 save >/dev/null; sleep 2
expect "old site runs" bash -c '[[ $(curl -s http://127.0.0.1:5000/api/health) == *connected* ]]'

echo "=== deploy before setup refuses"
out=$(D 2>&1); expect "refuses without setup" grep -q "not set up yet" <<<"$out"

echo "=== setup"
bash "$WORK/deploy/deploy.sh" --setup
expect "backend.env copied" test -f ~/myst-live/shared/backend.env
expect "uploads copied" test "$(ls ~/myst-live/shared/uploads | wc -l)" = 3
expect "originals kept" test "$(ls ~/myst-tattoo/backend/uploads | wc -l)" = 3
expect "backup made" bash -c 'ls ~/myst-uploads-backup-*.tar.gz'
bash "$WORK/deploy/deploy.sh" --setup >/dev/null 2>&1; expect "setup twice is harmless" test "$(ls ~/myst-live/shared/uploads | wc -l)" = 3
echo d > ~/myst-tattoo/backend/uploads/d.webp   # uploaded after setup

echo "=== first deploy fails its check: pm2 goes back to the old setup"
touch $T/src/backend/CRASH; crash=$(commit crash)
D "$crash"; st=$?
expect "first deploy failure exits non-zero" test $st -ne 0
expect "old site back" bash -c '[[ $(curl -s http://127.0.0.1:5000/api/health) == *connected* ]]'
expect "old api cwd" bash -c "[[ \$(pm2 jlist | grep -o '\"pm_cwd\":\"[^\"]*\"' | head -1) == *myst-tattoo/* ]]"
expect "web old up" test "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/en)" = 200
expect "no current link" test ! -e ~/myst-live/current
expect "failed release removed" test "$(ls ~/myst-live/releases | wc -l)" = 0

echo "=== first deploy works"
rm $T/src/backend/CRASH; v2=$(commit v2)
D; st=$?
expect "deploy v2 ok" test $st -eq 0
expect "live is v2" test "$(rev_live)" = "$v2"
expect "uploadDir shared" bash -c '[[ $(curl -s http://127.0.0.1:5000/api/health) == *myst-live/shared/uploads* ]]'
expect "late photo copied" test -f ~/myst-live/shared/uploads/d.webp
expect "photo via site" test "$(curl -s http://127.0.0.1:3000/uploads/d.webp)" = d
expect "api runs from a release" bash -c '[[ $(pm2 jlist | grep -o "\"pm_cwd\":\"[^\"]*\"" | head -1) == *myst-live/releases/* ]]'
expect ".env is a link" test -L ~/myst-live/current/backend/.env

echo "=== second deploy reuses the build cache"
echo 3 > "$T/src/v3"; v3=$(commit v3)
out=$(D "$v3" 2>&1); st=$?; echo "$out" | tail -3
expect "deploy v3 ok" test $st -eq 0
expect "cache reused" grep -q "cache reused: true" <<<"$out"
expect "live is v3" test "$(rev_live)" = "$v3"

echo "=== a failed build leaves the site alone"
touch $T/src/frontend/BREAK_BUILD; brk=$(commit broken-build)
n_before=$(ls ~/myst-live/releases | wc -l)
pid_before=$(pm2 pid myst-api)
out=$(D "$brk" 2>&1); st=$?; echo "$out" | tail -3
expect "build failure exits non-zero" test $st -ne 0
expect "says untouched" grep -q "was not touched" <<<"$out"
expect "still v3" test "$(rev_live)" = "$v3"
expect "api not restarted" test "$(pm2 pid myst-api)" = "$pid_before"
expect "failed release removed" test "$(ls ~/myst-live/releases | wc -l)" = "$n_before"
rm $T/src/frontend/BREAK_BUILD

echo "=== a release that crashes is rolled back"
touch $T/src/backend/CRASH; crash2=$(commit crash2)
out=$(D "$crash2" 2>&1); st=$?; echo "$out" | tail -4
expect "crash exits non-zero" test $st -ne 0
expect "back on v3" test "$(rev_live)" = "$v3"
expect "web up" test "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/en)" = 200
expect "current points to v3" bash -c "[[ \$(cat ~/myst-live/current/REVISION) == $v3 ]]"
rm $T/src/backend/CRASH

echo "=== --rollback"
bash "$WORK/deploy/deploy.sh" --rollback; st=$?
expect "rollback ok" test $st -eq 0
expect "live is v2 after rollback" test "$(rev_live)" = "$v2"

echo "=== two deploys at once"
echo 4 > "$T/src/v4"; v4=$(commit v4)
D "$v4" > $T/a.log 2>&1 & a=$!
sleep 1
D "$v4" > $T/b.log 2>&1 & b=$!
wait $a; sa=$?; wait $b; sb=$?
expect "both finished ok" test "$sa$sb" = 00
expect "one waited" grep -q "waiting" $T/a.log $T/b.log
expect "live is v4" test "$(rev_live)" = "$v4"
expect "at most 3 releases" test "$(ls ~/myst-live/releases | wc -l)" -le 3

echo "=== after a reboot pm2 brings back the live release"
pm2 kill >/dev/null; pm2 resurrect >/dev/null; sleep 3
expect "resurrected v4" test "$(rev_live)" = "$v4"
expect "resurrected uploadDir" bash -c '[[ $(curl -s http://127.0.0.1:5000/api/health) == *myst-live/shared/uploads* ]]'

echo "=== bad commit id"
out=$(D deadbeefdeadbeef 2>&1); expect "unknown commit refused" grep -q "not found" <<<"$out"

echo; echo "::notice::RESULT: $pass passed, $fail failed"
pm2 kill >/dev/null 2>&1
if [ "$fail" -gt 0 ]; then printf 'failed: %s\n' "${failed[@]}"; exit 1; fi
