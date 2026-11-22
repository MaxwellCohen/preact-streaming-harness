import { h, hydrate, render } from 'preact';
export { h, Fragment, Component, createContext } from 'preact';
export { Suspense, memo, lazy } from 'preact/compat';
export {
	useState,
	useId,
	useContext,
	useEffect,
	useLayoutEffect,
	useRef
} from 'preact/hooks';

export const FW = 'preact';
export function mount(vnode, el, hyd) {
	(hyd ? hydrate : render)(vnode, el);
}
