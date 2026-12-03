import React, { useEffect, useState } from 'react';
import { useTranslation } from 'next-i18next/pages';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'motion/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

/** What the cursor is over: the page, the navigation (lens), or an element with its own label (data-cursor="view"). */
type CursorState = { kind: 'idle' | 'lens' | 'label'; label: string };

const IDLE: CursorState = { kind: 'idle', label: '' };

/**
 * A red dot that follows the mouse with a little lag. Over the navigation it becomes a lens,
 * and it shows a word ("View") over elements marked with data-cursor.
 * Mouse only: on touch screens and with reduced motion the normal cursor stays alone.
 */
const CursorDot = () => {
	const { t } = useTranslation('common');
	const reduceMotion = useReducedMotion();
	const [enabled, setEnabled] = useState<boolean>(false);
	const [visible, setVisible] = useState<boolean>(false);
	const [state, setState] = useState<CursorState>(IDLE);

	const x = useMotionValue(-100);
	const y = useMotionValue(-100);
	const springX = useSpring(x, { stiffness: 500, damping: 40, mass: 0.5 });
	const springY = useSpring(y, { stiffness: 500, damping: 40, mass: 0.5 });

	/** LIFECYCLES **/
	useEffect(() => {
		// only where there is a real mouse
		const query = window.matchMedia('(hover: hover) and (pointer: fine)');
		const update = () => setEnabled(query.matches && !reduceMotion);
		const frame = requestAnimationFrame(update);
		query.addEventListener('change', update);
		return () => {
			cancelAnimationFrame(frame);
			query.removeEventListener('change', update);
		};
	}, [reduceMotion]);

	useEffect(() => {
		if (!enabled) return;
		document.documentElement.classList.add('has-cursor-dot');

		const move = (event: PointerEvent) => {
			if (event.pointerType !== 'mouse') return;
			x.set(event.clientX);
			y.set(event.clientY);
			const target = event.target instanceof Element ? event.target : null;
			// over anything you can type in or click, only the normal cursor shows
			// (the navigation lens and the labelled cards keep the dot: they are its own effects)
			const special = target?.closest('[data-cursor], #top a, #top button');
			const actionable = target?.closest(
				'input, textarea, select, [contenteditable="true"], a, button, [role="button"], [role="link"], label, summary',
			);
			setVisible(!actionable || !!special);
			const labelled = target?.closest<HTMLElement>('[data-cursor]');
			if (labelled) {
				const label = labelled.dataset.cursor ?? '';
				setState((current) =>
					current.kind === 'label' && current.label === label ? current : { kind: 'label', label },
				);
				return;
			}
			// over the navigation the dot becomes a magnifying lens (the link under it zooms in, see general.scss)
			const lens = target?.closest('#top a, #top button');
			setState((current) => {
				// buttons and links keep the small dot: it only changes for the lens and for labelled cards
				const kind = lens ? 'lens' : 'idle';
				return current.kind === kind ? current : { kind, label: '' };
			});
		};
		const leave = () => setVisible(false);

		window.addEventListener('pointermove', move, { passive: true });
		document.documentElement.addEventListener('pointerleave', leave);
		return () => {
			document.documentElement.classList.remove('has-cursor-dot');
			window.removeEventListener('pointermove', move);
			document.documentElement.removeEventListener('pointerleave', leave);
		};
	}, [enabled, x, y]);

	if (!enabled) return null;

	const size = state.kind === 'label' ? 92 : state.kind === 'lens' ? 78 : 18;

	return (
		<motion.div className={`cursor-dot ${state.kind}`} style={{ x: springX, y: springY }} aria-hidden={'true'}>
			<motion.span
				className={'cursor-body'}
				animate={{ width: size, height: size, opacity: visible ? 1 : 0 }}
				transition={{ type: 'spring', stiffness: 380, damping: 26 }}
			>
				<AnimatePresence>
					{state.kind === 'label' && (
						<motion.span
							key={state.label}
							className={'cursor-label'}
							initial={{ opacity: 0, scale: 0.6 }}
							animate={{ opacity: 1, scale: 1 }}
							exit={{ opacity: 0, scale: 0.6 }}
							transition={{ duration: 0.2 }}
						>
							{t(`cursor.${state.label}`)}
						</motion.span>
					)}
				</AnimatePresence>
			</motion.span>
		</motion.div>
	);
};

export default CursorDot;
