# Streaming hydration harness

Runs the same Suspense trees through React and through any pair of Preact / preact-render-to-string checkouts, in a real browser, under random orderings of what a streamed page can do.

The browser version runs at https://preact-streaming-harness.to-email-max.workers.dev.

## Set up

The Preact builds are bundled from source, from checkouts in a `wt/` folder next to this one (or set `PREACT_DIR` to the folder that holds `wt/`):

| Folder | Repository | Branch or commit | Target |
| --- | --- | --- | --- |
| `wt/base-preact` | preactjs/preact | `main` | `main` |
| `wt/base-rts` | preactjs/preact-render-to-string | `main` | `main`, `newOnMain` |
| `wt/feature-preact` | preactjs/preact | `feature/dpu-streaming` (preactjs/preact#5401) | `feature` |
| `wt/feature-rts` | preactjs/preact-render-to-string | `feature/dpu-streaming` (preactjs/preact-render-to-string#504) | `feature` |
| `wt/preact` | MaxwellCohen/preact | `dpu-boundary-hydration` (preactjs/preact#5407) | `newOnMain`, `island`, `dpu` |
| `wt/rts-island` | MaxwellCohen/preact-render-to-string | `island-boundary-streaming` (preactjs/preact-render-to-string#508) | `island` |
| `wt/rts` | MaxwellCohen/preact-render-to-string | `dpu-boundary-streaming` (preactjs/preact-render-to-string#509) | `dpu` |

Each Preact checkout needs its dependencies installed. Then:

```
npm install
node run.mjs target=dpu            # step 2: #5407 + #509 (see targets.mjs)
node run.mjs target=island         # step 1: #5407 + #508
node run.mjs target=react          # the reference
node run.mjs target=main           # upstream main (<preact-island>)
node run.mjs target=newOnMain      # #5407 alone, render-to-string main
node run.mjs target=feature        # preactjs/preact#5401 + preactjs/preact-render-to-string#504
```

React always hydrates the whole document, as it expects for streaming. Playwright's Chrome channel runs the default runs, and `browser=firefox|webkit` needs Playwright's own browsers installed.

Options: `n=40` schedules per scenario, `seed=1`, `only=a,b`, `split=0.25` (share of chunks written in two halves), `cut=0.1` (share of runs whose connection drops), `mode=async` (one write through `renderToStringAsync`), `mode=doc` (the framework renders `<html>` and hydrates the document), `browser=firefox|webkit` (no native `<template for>`), `trace=1 raw=1 litter=1` for debugging, `order=ab sched="W w2 H w2"` to replay one run.

## How a run works

`scenarios.jsx` holds 74 trees. Each lists the gates the server waits on (`serverGates`, one streamed chunk each) and the gates the client waits on (`clientGates`, a lazy component that isn't loaded when hydration reaches it). In the trees, `<Suspends server="a" client="x">` is where they wait.

The server renders the tree and the response is cut where it waited. The browser then writes those parts into an iframe with `document.write`, so the real parser sees them, in a random schedule mixed with:

- `H` hydrate, at any point after the shell
- `W` the next part of the response, `Wa`/`Wb` the same in two halves cut at a random byte
- `C:x` a lazy component finishes loading
- `U` the app re-renders, `A:x` an action (reorder, hide, show, re-key, suspend later)
- `K` a click on every button that is hydrated by then
- `CUT` the connection drops

with nothing, a few microtasks or a macrotask between steps.

## What counts as a failure

After everything has arrived and loaded, the same tree is rendered from scratch next to it with the same actions applied. A run fails when

- the hydrated DOM (elements, attributes and text, whatever markers are around them) differs from that render, right away, after clicking every button, or after one more re-render
- an effect ran more than once or a ref was missing (`data-m`)
- an id shows up twice
- anything was logged as an error

It also reports, without failing the run:

- **glitch**: an id was visible twice at some step along the way
- **kept**: how many buttons are still the nodes the parser created, i.e. server DOM that was hydrated rather than thrown away
- **recov**: React reported a recoverable error (it switched a boundary to client rendering)
- **litter** (console only): templates, processing instructions or pending markers left in the document

`out/<target>/summary.<mode>.json` has the numbers per scenario.

## Publish the browser version

`node build-site.mjs` records the server responses of every target into `site/`, along with the latest `out/*/summary.*.json` results. `wrangler deploy` publishes `site/` to https://preact-streaming-harness.to-email-max.workers.dev. The page replays those responses in the visitor's browser with the same schedules and checks as `run.mjs` (`site/runner.js` is a copy, so keep the two in sync).
