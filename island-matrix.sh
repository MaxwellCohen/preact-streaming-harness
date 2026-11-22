#!/bin/bash
cd "$(dirname "$0")"
O="split=0.35 cut=0.1 show=1"
node run.mjs target=island n=40 seed=941 $O > out/m-island-chrome.txt 2>&1
node run.mjs target=island nobuild=1 n=25 seed=942 $O browser=firefox > out/m-island-firefox.txt 2>&1
node run.mjs target=island nobuild=1 n=25 seed=943 $O browser=webkit > out/m-island-webkit.txt 2>&1
node run.mjs target=island nobuild=1 n=25 seed=944 $O mode=doc > out/m-island-doc.txt 2>&1
for f in out/m-island-*.txt; do echo "$f: $(tail -n 1 $f)"; done
grep -h -A4 "^FAIL" out/m-island-*.txt | cut -c1-600 | head -30
