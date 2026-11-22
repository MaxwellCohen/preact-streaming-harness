import { h } from 'fw';
import { renderStream, renderAsync } from 'fw-server';
import { App, Doc, resetEnv, gate, scenarios } from './scenarios.jsx';
export { scenarios };

const tick = () => new Promise((r) => setTimeout(r, 4));
const HEAD = '<!DOCTYPE html><html><head><title>t</title></head><body><div id="root">';
const TAIL = '</div></body></html>';

/**
 * Render a scenario and cut the response where the server waited: writes[0]
 * is the shell, and every gate in `order` ('!' aborts) adds one more.
 */
export async function ssr(name, order, mode) {
	resetEnv();
	const errors = [];
	if (mode == 'async') {
		const p = Promise.resolve()
			.then(() => renderAsync(<App name={name} />))
			.then((html) => ({ html }), (e) => ({ e }));
		await tick();
		for (const k of order) {
			if (k != '!') gate('s:' + k).open();
			await tick();
		}
		const { html, e } = await p;
		// renderToStringAsync rejects when anything below fails
		if (e) return { writes: null, errors: [String(e && e.message)] };
		return { writes: [HEAD + html + TAIL], errors };
	}
	// mode "doc": the framework renders <html> itself
	const doc = mode == 'doc';
	const out = [doc ? '' : HEAD];
	const ac = new AbortController();
	const stream = await renderStream(doc ? <Doc name={name} /> : <App name={name} />, {
		signal: ac.signal,
		onError(e) {
			errors.push(String((e && e.message) || e));
		}
	});
	const dec = new TextDecoder();
	const reader = stream.getReader();
	const pump = (async () => {
		for (;;) {
			const { done, value } = await reader.read();
			if (done) break;
			out[out.length - 1] += dec.decode(value, { stream: true });
		}
	})();
	await tick();
	for (const k of order) {
		out.push('');
		if (k == '!') ac.abort(new Error('aborted'));
		else gate('s:' + k).open();
		await tick();
		await tick();
	}
	out.push('');
	await pump.catch((e) => errors.push('stream: ' + String(e && e.message)));
	if (!doc) out[out.length - 1] += TAIL;
	return { writes: out, errors };
}
