import { build } from 'esbuild';
import fs from 'fs';
import { targets } from './targets.mjs';

const here = new URL('.', import.meta.url).pathname;

/** Preact's own mangle map, so a build from source matches a published one. */
function mangleCache(core) {
	const props = JSON.parse(fs.readFileSync(core + '/mangle.json', 'utf8')).props
		.props;
	const cache = {};
	for (const k in props) cache[k.slice(1)] = props[k];
	return cache;
}

export async function buildTarget(label) {
	const t = targets[label];
	if (!t) throw new Error('unknown target ' + label);
	const common = {
		bundle: true,
		jsxFactory: 'h',
		jsxFragment: 'Fragment',
		logLevel: 'warning',
		absWorkingDir: here
	};
	let alias, extra = {};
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
		...common,
		...extra,
		alias,
		entryPoints: ['ssr-entry.jsx'],
		platform: 'node',
		format: 'esm',
		outfile: `out/${label}/ssr.mjs`,
		define: def(true),
		conditions: t.fw == 'react' ? ['edge-light', 'worker', 'browser'] : []
	});
	await build({
		...common,
		...extra,
		alias,
		entryPoints: ['client-entry.jsx'],
		format: 'iife',
		outfile: `out/${label}/client.js`,
		define: def(false)
	});
}

if (import.meta.url == 'file://' + process.argv[1]) {
	for (const l of process.argv.slice(2)) {
		await buildTarget(l);
		console.log('built', l);
	}
}
