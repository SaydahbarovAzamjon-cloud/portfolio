import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { DM_Serif_Display } from 'next/font/google';
import {
	AnimationPlaybackControls,
	animate,
	motion,
	stagger,
	useAnimate,
	useMotionValue,
	useTransform,
} from 'motion/react';
import { endIntro, INTRO_SEEN_KEY } from '../../intro';
import character from '../../../public/img/intro/character.webp';
import tag from '../../../public/img/intro/tag.webp';
import linesTop from '../../../public/img/intro/lines-top.webp';
import linesLeg from '../../../public/img/intro/lines-leg.webp';

const serif = DM_Serif_Display({ weight: '400', subsets: ['latin'], display: 'swap', variable: '--font-intro' });

const EASE = [0.22, 1, 0.36, 1] as const;
const IN_OUT = [0.76, 0, 0.24, 1] as const;
/** The intro stays at least this long, so it can be read (ms). */
const MIN_TIME = 2600;
/** ...and never longer than this, even on a slow connection. */
const MAX_TIME = 7000;

/** The panel's curved left edge, in its own box (116.5vw wide): leans right towards the top. */
const PANEL_EDGE = 'M 5.63 0 C 5.22 30, 4.26 58, 0 100';

/** Each letter in its own mask, so it can rise into view. */
const letters = (text: string) =>
	text.split('').map((letter, index) => (
		<span key={`${letter}-${index}`} className={'intro-mask'}>
			<span className={'intro-letter'}>{letter === ' ' ? ' ' : letter}</span>
		</span>
	));

/**
 * The opening screen, once per visit: "Hello, I'm Azamjon" rises in while the illustrated
 * developer pushes a dark panel open as the page loads. At 100% he gives it one last shove,
 * the words leave, and the screen lifts away to the page underneath.
 *
 * Layers: background arcs, typography, and the character (body, "</>" tag, effort lines)
 * that moves together with the panel. Skip button (or Escape) ends it at once.
 * Reduced motion: no movement, a short fade. Not shown in the admin.
 */
const Intro = () => {
	const router = useRouter();
	const { t } = useTranslation('common');
	const admin = router.pathname.startsWith('/admin');
	const [scope, run] = useAnimate<HTMLDivElement>();
	const [gone, setGone] = useState<boolean>(false);
	const skipRef = useRef<() => void>(() => {});

	/** 0 → 100 while loading; past 100 is the final shove that pushes the panel out */
	const progress = useMotionValue<number>(0);
	const percent = useTransform(progress, (value) => `${Math.round(Math.min(value, 100))}%`);
	const bar = useTransform(progress, [0, 100], [0, 1]);
	const stageX = useTransform(progress, [0, 100, 160], ['0vw', '4vw', '75vw']);

	/** LIFECYCLES **/
	useEffect(() => {
		if (admin) return;
		try {
			if (sessionStorage.getItem(INTRO_SEEN_KEY)) return;
		} catch {
			// storage blocked: just play it
		}
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const root = document.documentElement;
		root.classList.add('intro-lock');
		window.scrollTo(0, 0);

		let cancelled = false;
		let finished = false;
		let frame = 0;
		const loops: AnimationPlaybackControls[] = [];
		const timers: number[] = [];

		/** 1. ENTRANCE: arcs draw, letters rise, the panel slides in and he steps up to it **/
		if (reduce) {
			void run('.intro-letter', { y: '0%' }, { duration: 0 });
			void run('.intro-panel', { x: '0vw' }, { duration: 0 });
			void run('.intro-character', { x: '0vw', opacity: 1 }, { duration: 0 });
			void run('.intro-chrome', { opacity: 1 }, { duration: 0 });
			void run(scope.current, { opacity: [0, 1] }, { duration: 0.4 });
		} else {
			void run('.intro-arcs path', { pathLength: [0, 1] }, { duration: 1.8, ease: EASE });
			void run(
				'.intro-letter',
				{ y: ['110%', '0%'] },
				{ duration: 0.95, ease: EASE, delay: stagger(0.045, { startDelay: 0.15 }) },
			);
			void run('.intro-panel', { x: ['30vw', '0vw'] }, { duration: 1.1, ease: EASE, delay: 0.1 });
			void run('.intro-character', { x: ['-14vw', '0vw'], opacity: [0, 1] }, { duration: 1.2, ease: EASE, delay: 0.3 });
			void run('.intro-chrome', { opacity: [0, 1] }, { duration: 0.6, delay: 0.4 });

			// 2. PUSHING: he leans into the panel again and again; the tag bobs, the effort lines flicker
			timers.push(
				window.setTimeout(() => {
					loops.push(
						animate(
							scope.current.querySelector('.intro-body') as Element,
							{ rotate: [0, -1.4, 0], x: [0, 6, 0] },
							{ duration: 1.1, ease: 'easeInOut', repeat: Infinity },
						),
						animate(
							scope.current.querySelector('.intro-tag') as Element,
							{ y: [0, -8, 0], rotate: [0, -8, 0] },
							{ duration: 1.4, ease: 'easeInOut', repeat: Infinity },
						),
						animate(
							scope.current.querySelectorAll('.intro-lines'),
							{ opacity: [0.25, 1, 0.25], x: [5, -3, 5] },
							{ duration: 0.55, ease: 'easeInOut', repeat: Infinity },
						),
					);
				}, 1300),
			);
		}

		/** 3. LOADING: real page load, but never under MIN_TIME or over MAX_TIME **/
		let loaded = document.readyState === 'complete';
		const onLoad = () => {
			loaded = true;
		};
		window.addEventListener('load', onLoad);
		const start = performance.now();
		const tick = (now: number) => {
			const elapsed = now - start;
			const ready = loaded || elapsed > MAX_TIME;
			const target = Math.min(ready ? 100 : 92, (elapsed / (reduce ? 1000 : MIN_TIME)) * 100);
			const value = progress.get() + (target - progress.get()) * 0.08;
			progress.set(value > 99.6 ? 100 : value);
			if (progress.get() >= 100) {
				void leave();
				return;
			}
			frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);

		const finish = () => {
			try {
				sessionStorage.setItem(INTRO_SEEN_KEY, '1');
			} catch {
				// nothing to remember with
			}
			root.classList.remove('intro-lock');
			if (!cancelled) setGone(true);
		};

		/** 4. EXIT: one last shove, the words go up, the screen lifts off the page **/
		const leave = async () => {
			if (finished) return;
			finished = true;
			loops.forEach((loop) => loop.stop());
			if (reduce) {
				endIntro();
				await run(scope.current, { opacity: 0 }, { duration: 0.5 });
				finish();
				return;
			}
			void run('.intro-body', { rotate: -3, x: 14 }, { duration: 0.35, ease: EASE });
			void run('.intro-lines', { opacity: 1 }, { duration: 0.2 });
			await Promise.all([
				animate(progress, 160, { duration: 1, ease: [0.6, 0, 0.3, 1], delay: 0.15 }),
				run(
					'.intro-letter',
					{ y: '-110%' },
					{ duration: 0.7, ease: IN_OUT, delay: stagger(0.03, { startDelay: 0.3 }) },
				),
				run('.intro-chrome', { opacity: 0 }, { duration: 0.4, delay: 0.2 }),
			]);
			endIntro();
			await run(
				scope.current,
				{ clipPath: ['inset(0% 0% 0% 0%)', 'inset(0% 0% 100% 0%)'] },
				{ duration: 0.9, ease: IN_OUT },
			);
			finish();
		};

		/** SKIP: fade straight to the page **/
		skipRef.current = async () => {
			if (finished) return;
			finished = true;
			cancelAnimationFrame(frame);
			loops.forEach((loop) => loop.stop());
			endIntro();
			await run(scope.current, { opacity: 0 }, { duration: 0.45 });
			finish();
		};
		const onKey = (event: KeyboardEvent) => {
			if (event.key === 'Escape') skipRef.current();
		};
		window.addEventListener('keydown', onKey);

		return () => {
			cancelled = true;
			cancelAnimationFrame(frame);
			timers.forEach((timer) => window.clearTimeout(timer));
			loops.forEach((loop) => loop.stop());
			window.removeEventListener('load', onLoad);
			window.removeEventListener('keydown', onKey);
			root.classList.remove('intro-lock');
		};
	}, [admin, progress, run, scope]);

	if (admin || gone) return null;

	return (
		<div ref={scope} className={`site-intro ${serif.variable}`} data-lenis-prevent>
			{/* background: two thin arcs */}
			<svg
				className={'intro-arcs'}
				viewBox={'0 0 1672 941'}
				preserveAspectRatio={'xMidYMid slice'}
				aria-hidden={'true'}
			>
				<path d={'M -60 820 C 380 740, 620 420, 700 -20'} />
				<path d={'M -80 470 C 160 760, 420 900, 760 941'} />
			</svg>

			<div className={'intro-logo intro-chrome'}>
				<svg viewBox={'0 0 34 32'} aria-hidden={'true'}>
					<path d={'M1 31 L13 1 L20 1 L9 31 Z'} />
					<path d={'M14 13 L19 1 L33 31 L25 31 Z'} />
				</svg>
				<span>
					<b>{t('intro.name')}</b>
					<small>{t('intro.portfolio')}</small>
				</span>
			</div>

			{/* typography */}
			<p className={'intro-title'} aria-label={`${t('intro.hello')}, ${t('intro.im')} ${t('intro.name')}`}>
				<span className={'intro-line'} aria-hidden={'true'}>
					{letters(t('intro.hello'))}
				</span>
				<span className={'intro-line'} aria-hidden={'true'}>
					{letters(`${t('intro.im')} `)}
					<span className={'accent'}>{letters(t('intro.name'))}</span>
				</span>
			</p>

			{/* the panel and the character move together: he pushes it */}
			<motion.div className={'intro-stage'} style={{ x: stageX }}>
				<div className={'intro-panel'} aria-hidden={'true'}>
					<svg className={'panel-edge'} viewBox={'0 0 100 100'} preserveAspectRatio={'none'}>
						<path d={PANEL_EDGE + ' L 100 100 L 100 0 Z'} />
					</svg>
					<svg className={'panel-glow'} viewBox={'0 0 100 100'} preserveAspectRatio={'none'}>
						<path d={PANEL_EDGE} vectorEffect={'non-scaling-stroke'} />
					</svg>
				</div>
				<div className={'intro-character'}>
					<div className={'intro-body'}>
						<Image src={character} alt={''} priority sizes={'(max-width: 768px) 75vw, 45vw'} />
						<Image src={tag} alt={''} className={'intro-tag'} sizes={'6vw'} />
						<Image src={linesTop} alt={''} className={'intro-lines lines-top'} sizes={'5vw'} />
						<Image src={linesLeg} alt={''} className={'intro-lines lines-leg'} sizes={'7vw'} />
					</div>
				</div>
			</motion.div>

			<div className={'intro-loading intro-chrome'} aria-hidden={'true'}>
				<span>{t('intro.loading')} ...</span>
				<span className={'bar'}>
					<motion.span style={{ scaleX: bar }} />
				</span>
			</div>

			<button type={'button'} className={'intro-skip intro-chrome'} onClick={() => skipRef.current()}>
				{t('intro.skip')}
			</button>

			<div className={'intro-progress intro-chrome'} role={'progressbar'} aria-label={t('intro.opening')}>
				<span>{t('intro.opening')} ...</span>
				<motion.span className={'percent'}>{percent}</motion.span>
				<span className={'line'}>
					<motion.span style={{ scaleX: bar }} />
				</span>
			</div>
		</div>
	);
};

export default Intro;
