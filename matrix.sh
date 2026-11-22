#!/bin/bash
# The full verification run. Options are written out: zsh doesn't split "$P".
cd "$(dirname "$0")"
O="split=0.35 cut=0.1 show=1"
node run.mjs target=dpu n=50 seed=701 $O > out/m-chrome.txt 2>&1
node run.mjs target=dpu nobuild=1 n=30 seed=702 $O browser=firefox > out/m-firefox.txt 2>&1
node run.mjs target=dpu nobuild=1 n=30 seed=703 $O browser=webkit > out/m-webkit.txt 2>&1
node run.mjs target=dpu nobuild=1 n=30 seed=704 $O mode=doc > out/m-doc.txt 2>&1
node run.mjs target=dpu nobuild=1 n=25 seed=705 $O mode=doc browser=firefox > out/m-doc-firefox.txt 2>&1
node run.mjs target=dpu nobuild=1 n=30 seed=706 mode=async show=1 > out/m-async.txt 2>&1
node run.mjs target=island n=40 seed=711 $O > out/m-island-chrome.txt 2>&1
node run.mjs target=island nobuild=1 n=25 seed=712 $O browser=firefox > out/m-island-firefox.txt 2>&1
node run.mjs target=island nobuild=1 n=25 seed=713 $O browser=webkit > out/m-island-webkit.txt 2>&1
node run.mjs target=island nobuild=1 n=25 seed=714 $O mode=doc > out/m-island-doc.txt 2>&1
node run.mjs target=main n=30 seed=701 $O > out/m-main.txt 2>&1
node run.mjs target=feature n=30 seed=701 $O > out/m-feature.txt 2>&1
node run.mjs target=react n=15 seed=701 $O > out/m-react.txt 2>&1
for f in out/m-*.txt; do echo "$f: $(tail -n 1 $f)"; done
