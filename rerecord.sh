#!/bin/bash
# Re-record a few trees for every saved run, with that run's settings, and merge them in.
cd "$(dirname "$0")"
ONLY="svg,svgImage,svgForeign,svgTitle"
S="split=0.35 cut=0.1 show=0"
run() { # label file-suffix args...
  local label=$1 suffix=$2; shift 2
  node run.mjs target=$label only=$ONLY tag=part "$@" > /dev/null 2>&1
  python3 -I merge-summary.py "out/$label/summary.$suffix.json" "$(ls -t out/$label/summary.*part.json | head -1)"
}
for t in react main newOnMain feature island dpu; do run $t stream.compare n=20 seed=1001 $S; done
run dpu stream.firefox n=30 seed=702 $S browser=firefox
run dpu stream.webkit n=30 seed=703 $S browser=webkit
run dpu doc n=30 seed=704 $S mode=doc
run dpu doc.firefox n=25 seed=705 $S mode=doc browser=firefox
run island stream.firefox n=25 seed=942 $S browser=firefox
run island stream.webkit n=25 seed=943 $S browser=webkit
run island doc n=25 seed=944 $S mode=doc
for t in main newOnMain island dpu; do run $t async n=30 seed=602 mode=async show=0; done
echo done
