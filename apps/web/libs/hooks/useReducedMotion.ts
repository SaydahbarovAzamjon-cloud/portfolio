import { useSyncExternalStore } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

const subscribe = (onChange: () => void) => {
	const media = window.matchMedia(QUERY);
	media.addEventListener('change', onChange);
	return () => media.removeEventListener('change', onChange);
};

/**
 * "Reduce motion" from the visitor's settings, safe for server rendering.
 * The server cannot know it, so the first (hydrating) render says false like the server did,
 * then React re-renders with the real value. motion's own useReducedMotion reads it straight
 * away in the browser, so pages rendered differently from the server's HTML.
 */
export const useReducedMotion = () =>
	useSyncExternalStore(
		subscribe,
		() => window.matchMedia(QUERY).matches,
		() => false,
	);
