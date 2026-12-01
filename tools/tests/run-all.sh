#!/bin/bash
# Regression suite. Start a static server first:  (cd projects/ro-norsk/code && python3 -m http.server 8765 &)
# playwright-core: set PW=/path/to/node_modules/playwright-core (default: the scratchpad install).
cd "$(dirname "$0")"; fail=0
for t in ui breaks onboarding sync day-goal smoke focus sweep blocks-day dock bar trbug wordsel autoscroll daydone minichart typo; do f=$t.cjs; echo "== $t"; node $f 2>&1 | grep -E "FAIL|threw|Error" && fail=1; done
[ $fail = 0 ] && echo "ALL OK" || { echo "SOME FAILED"; exit 1; }
