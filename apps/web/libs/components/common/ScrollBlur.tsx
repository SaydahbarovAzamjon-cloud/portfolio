import { useEffect } from 'react';
import { useMotionValueEvent, useScroll, useSpring, useTransform, useVelocity } from 'motion/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

/** Blur (px) at the fastest scroll; slow scrolling gives proportionally less. */
const MAX_BLUR = 6;
/** Scroll speed (px per second) that reaches MAX_BLUR. */
const FAST = 3000;

/**
 * While the page scrolls, the bottom edge of the screen turns into frosted glass: whatever passes
 * under it blurs, more towards the very bottom and more the faster you scroll, and it clears when
 * scrolling stops (like iOS). It writes --scroll-blur, which the edge layers use (see general.scss).
 */
const ScrollBlur = () => {
	const reduceMotion = useReducedMotion();
	const { scrollY } = useScroll();
	const velocity = useVelocity(scrollY);
	const target = useTransform(velocity, [-FAST, 0, FAST], [MAX_BLUR, 0, MAX_BLUR], { clamp: true });
	// eased, so the blur fades in and out instead of flickering with every wheel step
	const blur = useSpring(target, { stiffness: 120, damping: 24 });

	useMotionValueEvent(blur, 'change', (value) => {
		if (reduceMotion) return;
		// below a twentieth of a pixel it is simply sharp
		document.documentElement.style.setProperty('--scroll-blur', value < 0.05 ? '0px' : `${value.toFixed(2)}px`);
	});

	/** LIFECYCLES **/
	useEffect(
		() => () => {
			document.documentElement.style.removeProperty('--scroll-blur');
		},
		[],
	);

	// always rendered, so the server and the browser agree; "reduce motion" hides it in CSS (general.scss)
	// three layers, each blurring harder and covering less, so the blur grows smoothly towards the edge
	return (
		<div className={'scroll-edge'} aria-hidden={'true'}>
			<i />
			<i />
			<i />
		</div>
	);
};

export default ScrollBlur;
