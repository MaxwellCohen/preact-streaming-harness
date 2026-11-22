import { renderToReadableStream } from 'preact-render-to-string/stream';
import { renderToStringAsync } from 'preact-render-to-string';

export function renderStream(vnode, { signal, onError }) {
	return renderToReadableStream(vnode, { signal, onError });
}

/** The whole document in one write, through renderToStringAsync. */
export function renderAsync(vnode) {
	return renderToStringAsync(vnode);
}
