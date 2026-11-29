// node build-site.mjs : bundles the targets into site-build/, records streamed
// responses into site/data/, copies results into site/results.json.
import { build } from 'esbuild';
import fs from 'fs';
import { targets } from './targets.mjs';

const here = new URL('.', import.meta.url).pathname;
const site = here + 'site/';
const names = {
	react: 'React 19.3.1',
	main: 'Preact main (`<preact-island>`)',
	newOnMain: 'preactjs/preact#5407 alone, render-to-string `main`',
	feature: 'preactjs/preact#5401 + preactjs/preact-render-to-string#504 (the reverted DPU work, with every upstream fix)',
	island: 'Step 1: boundary ranges + `<preact-island>` (preactjs/preact#5407 + preactjs/preact-render-to-string#508)',
	dpu: 'Step 2: boundary ranges + `<template for>` (preactjs/preact#5407 + preactjs/preact-render-to-string#509)'
};
const MAX_ORDERS = 6;

function mangleCache(core) {
	const props = JSON.parse(fs.readFileSync(core + '/mangle.json', 'utf8')).props.props;
	const cache = {};
	for (const k in props) cache[k.slice(1)] = props[k];
	return cache;
}

// same options as build.mjs, other output folder
async function buildTarget(label, outDir) {
	const t = targets[label];
	const common = { bundle: true, jsxFactory: 'h', jsxFragment: 'Fragment', logLevel: 'warning', absWorkingDir: here };
	let alias,
		extra = {};
	if (t.fw == 'react') {
		alias = { fw: './fw/react.js', 'fw-server': './fw/react-server.js' };
		extra = { define: { 'process.env.NODE_ENV': '"production"' } };
	} else {
		alias = {
			fw: './fw/preact.js',
			'fw-server': './fw/preact-server.js',
			'preact-render-to-string/stream': t.rts + '/src/stream.js',
			'preact-render-to-string': t.rts + '/src/index.js',
			'preact/hooks': t.core + '/hooks/src/index.js',
			'preact/compat': t.core + '/compat/src/index.js',
			preact: t.core + '/src/index.js'
		};
		extra = {
			mangleProps: /^_[^_]/,
			mangleCache: mangleCache(t.core),
			reserveProps: /^(_renderers|__.*)$/
		};
	}
	const def = (server) => ({ ...(extra.define || {}), SERVER: String(server) });
	await build({
		...common, ...extra, alias,
		entryPoints: ['ssr-entry.jsx'],
		platform: 'node',
		format: 'esm',
		outfile: `${outDir}/ssr.mjs`,
		define: def(true),
		conditions: t.fw == 'react' ? ['edge-light', 'worker', 'browser'] : []
	});
	await build({
		...common, ...extra, alias,
		entryPoints: ['client-entry.jsx'],
		format: 'iife',
		outfile: `${outDir}/client.js`,
		define: def(false)
	});
}

let seed = 12345;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
function orders(s) {
	if (s.length <= 1) return [[...s]];
	const key = (a) => a.join('\u0000');
	const out = [[...s]],
		seen = new Set([key(s)]);
	let total = 1;
	for (let i = 2; i <= s.length; i++) total *= i;
	const want = Math.min(MAX_ORDERS, total);
	while (out.length < want) {
		const a = [...s];
		for (let i = a.length - 1; i > 0; i--) {
			const j = Math.floor(rnd() * (i + 1));
			[a[i], a[j]] = [a[j], a[i]];
		}
		if (!seen.has(key(a))) (seen.add(key(a)), out.push(a));
	}
	return out;
}

fs.mkdirSync(site + 'data', { recursive: true });
let scenarioMeta;
const only = process.argv.slice(2);
for (const label of Object.keys(names)) {
	if (only.length && !only.includes(label)) continue;
	const dir = `${here}site-build/${label}`;
	await buildTarget(label, `site-build/${label}`);
	const { ssr, scenarios } = await import(`${dir}/ssr.mjs?${Date.now()}`);
	const inits = [];
	const strip = (w) =>
		w.replace(/<script>([^<]|<(?!\/script>)){200,}?<\/script>/g, (m) => {
			const body = m.slice(8, -9);
			let i = inits.indexOf(body);
			if (i < 0) i = inits.push(body) - 1;
			return `<script>@@INIT${i}@@</script>`;
		});
	const data = {};
	for (const name of Object.keys(scenarios)) {
		data[name] = [];
		for (const order of orders(scenarios[name].serverGates)) {
			// React hydrates a streamed page as a whole document (see run.mjs)
			const res = await ssr(name, order, label == 'react' ? 'doc' : 'stream');
			data[name].push(
				res.writes
					? { order, writes: res.writes.map(strip) }
					: { order, error: (res.errors || []).join(' | ') }
			);
		}
	}
	fs.writeFileSync(`${site}data/${label}.json`, JSON.stringify({ label, name: names[label], inits, scenarios: data }));
	fs.copyFileSync(`${dir}/client.js`, `${site}${label}.client.js`);
	scenarioMeta = scenarios;
	console.log('built', label, 'inits', inits.length);
}

// scenarios.json (needs a full run for the metadata)
{
	if (!scenarioMeta) {
		const { scenarios } = await import(`${here}site-build/${Object.keys(names)[0]}/ssr.mjs?${Date.now()}`);
		scenarioMeta = scenarios;
	}
	const lines = fs.readFileSync(here + 'scenarios.jsx', 'utf8').split('\n');
	const start = lines.findIndex((l) => l.startsWith('export const scenarios = {'));
	const src = {};
	for (let i = start + 1; i < lines.length; i++) {
		const m = /^\t(\w+): \{\s*$/.exec(lines[i]);
		if (!m) continue;
		let j = i;
		while (!/^\t\},?\s*$/.test(lines[j])) j++;
		src[m[1]] = lines.slice(i, j + 1).map((l) => l.replace(/^\t/, '')).join('\n').replace(/,$/, '');
		i = j;
	}
	const out = Object.keys(scenarioMeta).map((name) => {
		const sc = scenarioMeta[name];
		return {
			name, about: sc.about || '', serverGates: sc.serverGates, clientGates: sc.clientGates, seq: sc.seq || [],
			expectErrors: !!sc.expectErrors, dupOk: !!sc.dupOk,
			ext: !!sc.ext, foreign: !!sc.foreign, interactive: !!sc.interactive, split: sc.split, cut: sc.cut,
			source: src[name] || ''
		};
	});
	const missing = out.filter((o) => !o.source).map((o) => o.name);
	if (missing.length) console.warn('no source for', missing.join(','));
	fs.writeFileSync(site + 'scenarios.json', JSON.stringify(out));
}

// recorded results
{
	const results = [];
	for (const label of Object.keys(names)) {
		for (const f of ['stream', 'stream.firefox', 'stream.webkit', 'doc', 'doc.firefox', 'async']) {
			// The comparison run, where every build ran the same schedules, stands
			// in for the stream run in Chrome.
			const cmp = `${process.env.COMPARE_DIR || here + 'out'}/${label}/summary.stream.compare.json`;
			const p = f == 'stream' && fs.existsSync(cmp) ? cmp : `${here}out/${label}/summary.${f}.json`;
			if (!fs.existsSync(p)) continue;
			try {
				const j = JSON.parse(fs.readFileSync(p, 'utf8'));
				const [mode, browser = 'chrome'] = f.split('.');
				results.push({ label, mode, browser, n: j.n, seed: j.seed, totals: j.totals, scenarios: j.scenarios });
			} catch (e) {
				console.warn('skip', p, e.message);
			}
		}
	}
	fs.writeFileSync(site + 'results.json', JSON.stringify(results));
	console.log('results', results.length);
}

// comparison run (same seed and schedules for every target), kept apart from the other summaries.
// COMPARE_DIR points at a folder of <label>/summary.stream.compare.json (default: out/).
{
	const dir = process.env.COMPARE_DIR || here + 'out';
	const compare = [];
	for (const label of Object.keys(names)) {
		const p = `${dir}/${label}/summary.stream.compare.json`;
		if (!fs.existsSync(p)) continue;
		try {
			const j = JSON.parse(fs.readFileSync(p, 'utf8'));
			compare.push({ label, mode: 'stream', browser: 'chrome', n: j.n, seed: j.seed, totals: j.totals, scenarios: j.scenarios });
		} catch (e) {
			console.warn('skip', p, e.message);
		}
	}
	fs.writeFileSync(site + 'compare.json', JSON.stringify(compare));
	console.log('compare', compare.length);
}
