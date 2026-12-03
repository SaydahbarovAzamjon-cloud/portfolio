import { useSyncExternalStore } from 'react';

/**
 * Whether the opening intro has finished on this visit.
 * The hero waits for it, so its own entry animation plays when the intro lifts, not behind it.
 */
let ended = false;
const listeners = new Set<() => void>();

export const endIntro = () => {
	if (ended) return;
	ended = true;
	listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
	listeners.add(listener);
	return () => listeners.delete(listener);
};

/** true once the intro has played and lifted (stays false when there was no intro). */
export const useIntroEnded = () =>
	useSyncExternalStore(
		subscribe,
		() => ended,
		() => false,
	);

/** Seen once per browser session. */
export const INTRO_SEEN_KEY = 'intro-seen';
