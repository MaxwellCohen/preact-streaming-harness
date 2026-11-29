import { h, mount, FW } from 'fw';
import { App, Doc, env, gate, scenarios } from './scenarios.jsx';

const SKIP = /^(script|template|link|style|preact-island|ext-node)$/;
/** Elements and text only: what the user sees, whatever markers are around it. */
function ser(n) {
	let o = '';
	for (const c of n.childNodes) {
		if (c.nodeType == 3) o += c.data;
		else if (c.nodeType == 1 && !SKIP.test(c.localName) && !c.hidden) {
			// React leaves an empty style="" behind after hiding and showing a subtree
			const a = [...c.attributes]
				.filter((a) => a.name != 'style' || a.value)
				.map((a) => `${a.name}="${a.value}"`)
				.sort()
				.join(' ');
			// an element left in the wrong namespace looks the same in markup
			const ns = c.namespaceURI,
				tag = (ns.endsWith('xhtml') ? '' : ns.endsWith('svg') ? 'svg:' : 'math:') + c.localName;
			o += `<${tag}${a ? ' ' + a : ''}>${ser(c)}</${tag}>`;
		}
	}
	return o;
}
function mk(name, root, hyd, onRecoverable, doc) {
	const ctl = { q: [] };
	for (const m of ['act', 'bump'])
		ctl[m] = (a) => (ctl.impl ? ctl.impl[m](a) : ctl.q.push([m, a]));
	if (doc) mount(<Doc name={name} ctl={ctl} inner={FW == 'preact'} />, root.ownerDocument, hyd, onRecoverable);
	else mount(<App name={name} ctl={ctl} />, root, hyd, onRecoverable);
	return ctl;
}
window.__H = { ser, mk, gate, env, scenarios, FW };
