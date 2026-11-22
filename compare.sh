#!/bin/bash
# One run per build with the same seed and settings, for the page's side-by-side view.
cd "$(dirname "$0")"
for t in react main newOnMain feature island dpu; do
  node run.mjs target=$t n=20 seed=1001 split=0.35 cut=0.1 show=0 tag=compare > out/compare-$t.txt 2>&1
done
for t in react main newOnMain feature island dpu; do echo "$t: $(tail -n 1 out/compare-$t.txt)"; done
