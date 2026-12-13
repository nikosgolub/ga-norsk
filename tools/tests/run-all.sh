#!/bin/bash
# Full regression suite, run in parallel (JOBS at a time, default 3; 6 made slow tests time out). Run once before publishing;
# while iterating run a single file: node tools/tests/<name>.cjs
# Starts a static server on :8765 if none is listening. PW / CHROME / APP_URL can override defaults (see lib.cjs).
cd "$(dirname "$0")"
JOBS=${JOBS:-3}   # 3: keeps the owner's Mac responsive while the suite runs (Architect 2.12)
TESTS="hub about aiguard exam emoji mictest grammar ui breaks onboarding sync day-goal smoke focus sweep blocks-day dock bar trbug wordsel autoscroll daydone minichart typo brkfold modes words wordaudio press header hints titlerow icons pen popcopy guide bootfail homefoot easystart warmup pron remind breakcue homeb homec titlewrap font dlge trtip donecover chips poly"
if ! lsof -iTCP:8765 -sTCP:LISTEN >/dev/null 2>&1; then
  (cd ../.. && python3 -m http.server 8765 >/dev/null 2>&1 &) ; sleep 1
fi
out=$(mktemp -d); start=$(date +%s)
echo $TESTS | tr ' ' '\n' | xargs -P "$JOBS" -I{} sh -c 'node {}.cjs > "$0/{}.log" 2>&1; echo $? > "$0/{}.rc"' "$out"
fail=0
for t in $TESTS; do
  if [ "$(cat "$out/$t.rc")" != 0 ] || grep -qE "FAIL|threw|Error" "$out/$t.log"; then
    fail=1; echo "== $t FAILED"; grep -E "FAIL|threw|Error" "$out/$t.log" | head -20
  else echo "ok  $t"; fi
done
rm -rf "$out"; echo "time: $(( $(date +%s) - start )) s"
[ $fail = 0 ] && echo "ALL OK" || { echo "SOME FAILED"; exit 1; }
