// node size.mjs <preact checkout>... : min+gzip bytes of core and compat built from source (esbuild, same mangle map)
import { build } from 'esbuild';
import fs from 'fs';
import zlib from 'zlib';
for (const core of process.argv.slice(2)) {
	const props = JSON.parse(fs.readFileSync(core + '/mangle.json', 'utf8')).props.props;
	const cache = {};
	for (const k in props) cache[k.slice(1)] = props[k];
	const out = {};
	for (const [name, entry, external] of [['core', '/src/index.js', []], ['compat', '/compat/src/index.js', ['preact', 'preact/hooks']]]) {
		const r = await build({ entryPoints: [core + entry], bundle: true, minify: true, format: 'esm', write: false, external, mangleProps: /^_[^_]/, mangleCache: cache, reserveProps: /^(_renderers|__.*)$/, logLevel: 'error' });
		out[name] = zlib.gzipSync(r.outputFiles[0].contents, { level: 9 }).length;
	}
	console.log(core.split('/').pop(), JSON.stringify(out));
}
