#!/bin/bash
# One-command publish (Architect/owner 1.12):  tools/publish.sh "<commit message>"
# full suite → stamp --publish → commit → ff-merge into main → push (timeout, one retry) → background poll of the live site.
# Stops on the first failure. Tests that fail in the parallel run are retried once alone (exam/autoscroll flake under load).
set -u
cd "$(dirname "$0")/.."
MSG="${1:-}"; [ -n "$MSG" ] || { echo "usage: tools/publish.sh \"<commit message>\""; exit 2; }
SITE="https://nikosgolub.github.io/ga-norsk/js/core/build.js"
die(){ echo "PUBLISH STOPPED: $*"; exit 1; }

BR=$(git rev-parse --abbrev-ref HEAD)
echo "== tests (full suite)"
out=$(bash tools/tests/run-all.sh 2>&1); rc=$?
echo "$out" | grep -E "FAILED|ALL OK|SOME FAILED|time:"
if [ $rc != 0 ]; then
  for t in $(echo "$out" | sed -n 's/^== \(.*\) FAILED$/\1/p'); do
    echo "   retry $t alone"
    r=$(node "tools/tests/$t.cjs" 2>&1); { [ $? = 0 ] && ! echo "$r" | grep -qE "FAIL|threw"; } || { echo "$r" | grep -E "FAIL|threw" | head -10; die "test $t fails"; }
  done
  echo "   retries passed"
fi

echo "== stamp"
node tools/stamp.mjs --publish || die "stamp failed"
HASH=$(sed -n "s/^export const BUILD = '\([^']*\)';/\1/p" js/core/build.js)

echo "== commit on $BR"
git add -A || die "git add failed"
if git diff --cached --quiet; then echo "   nothing to commit"; else
  git commit -q -m "$MSG

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" || die "commit failed"
fi

if [ "$BR" != main ]; then
  echo "== merge $BR → main"
  git checkout -q main && git merge -q --ff-only "$BR" || { git checkout -q "$BR" 2>/dev/null; die "fast-forward of $BR into main is not possible (main moved?)"; }
fi

echo "== push"
push(){ timeout 90 git push -q origin main; }
push || { echo "   push failed or hung, retrying once"; sleep 5; push || die "push failed twice"; }
echo "   pushed $(git log --oneline -1)"

LOG="${TMPDIR:-/tmp}/ga-publish-$HASH.log"
nohup bash -c '
  for i in $(seq 1 60); do curl -s --max-time 10 "'"$SITE"'?x=$RANDOM" | grep -q "'"$HASH"'" && { echo "LIVE '"$HASH"' after $((i*10)) s"; exit 0; }; sleep 10; done
  echo "not live after 10 min ('"$HASH"')"' > "$LOG" 2>&1 &
echo "== deploy poll in background → $LOG"
echo "build $HASH, version $(sed -n "s/^export const VERSION = '\([^']*\)';/\1/p" js/core/build.js)"
