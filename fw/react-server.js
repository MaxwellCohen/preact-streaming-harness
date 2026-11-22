import { renderToReadableStream } from 'react-dom/server.edge';

export function renderStream(vnode, { signal, onError }) {
	return renderToReadableStream(vnode, { signal, onError });
}

/** React has no renderToStringAsync: wait for the whole stream instead. */
export async function renderAsync(vnode) {
	const stream = await renderToReadableStream(vnode, { onError() {} });
	await stream.allReady;
	return new Response(stream).text();
}
