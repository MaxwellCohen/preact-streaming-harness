import { hydrateRoot, createRoot } from 'react-dom/client';
export {
	createElement as h,
	Fragment,
	Component,
	createContext,
	Suspense,
	memo,
	lazy,
	useState,
	useId,
	useContext,
	useEffect,
	useLayoutEffect,
	useRef
} from 'react';

export const FW = 'react';
export function mount(vnode, el, hyd, onRecoverable) {
	if (hyd) {
		hydrateRoot(el, vnode, {
			onRecoverableError: (e) => onRecoverable(String((e && e.message) || e))
		});
	} else {
		createRoot(el).render(vnode);
	}
}
