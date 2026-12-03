import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { DM_Serif_Display } from 'next/font/google';
import { animate, motion, useAnimate, useMotionValue, useTransform } from 'motion/react';
import { LuVolume2, LuVolumeX } from 'react-icons/lu';
import { endIntro, INTRO_SEEN_KEY } from '../../intro';

const serif = DM_Serif_Display({ weight: '400', subsets: ['latin'], display: 'swap', variable: '--font-intro' });

const EASE = [0.22, 1, 0.36, 1] as const;
const IN_OUT = [0.76, 0, 0.24, 1] as const;

/** The walking video (10 s): he walks in, stops, turns to the camera. */
const VIDEO = '/video/intro-walk.mp4';
/** Its last frame, shown only when it cannot play (or for reduced motion). */
const POSTER = '/video/intro-walk-poster.webp';
/** The words come in letter by letter while he nears his spot (s in the video)... */
const WORDS_FROM = 4.8;
/** ...the last letter lands as he has turned to face the camera. */
const FACING = 7.3;
/** How long the words stay once they are all in, before the intro leaves (s). */
const HOLD = 0.6;
/** If the video stalls (slow network), go on anyway after this long (ms). */
const STALL_LIMIT = 16000;

/** Each letter on its own, so they can come in one after another. */
const letters = (text: string) =>
	text.split('').map((letter, index) => (
		<span key={`${letter}-${index}`} className={'intro-letter'}>
			{letter === ' ' ? ' ' : letter}
		</span>
	));

/**
 * The opening screen, once per visit. The walking video plays: he walks in from the left, stops
 * and turns to the camera. As he nears his spot "Hello, I'm Azamjon" comes in letter by letter beside
 * him, done as he faces the camera, and when the video ends the screen lifts away to the page.
 * The video starts muted (browsers allow no sound before a click); the sound button turns its own audio on.
 *
 * The video's light background is multiplied into the peach, so he stands on the site's colour.
 * Skip button (or Escape) ends it at once. Reduced motion: no video, his last frame and the
 * words, then a short fade. If the video cannot play, the same happens. Not shown in the admin.
 */
const Intro = () => {
	const router = useRouter();
	const { t } = useTranslation('common');
	const admin = router.pathname.startsWith('/admin');
	const [scope, run] = useAnimate<HTMLDivElement>();
	const videoRef = useRef<HTMLVideoElement>(null);
	const [gone, setGone] = useState<boolean>(false);
	const [sound, setSound] = useState<boolean>(false);
	const skipRef = useRef<() => void>(() => {});

	/** follows the video: 0 → 100 */
	const progress = useMotionValue<number>(0);
	const percent = useTransform(progress, (value) => `${Math.round(value)}%`);
	const bar = useTransform(progress, [0, 100], [0, 1]);

	/** LIFECYCLES **/
	useEffect(() => {
		const video = videoRef.current;
		if (admin || !video) return;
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
		const letterEls = Array.from(scope.current.querySelectorAll<HTMLElement>('.intro-letter'));
		let revealed = 0;
		let wordsDone: Promise<void> = Promise.resolve();
		let frame = 0;
		const timers: number[] = [];

		void run('.intro-chrome', { opacity: [0, 1] }, { duration: 0.6, delay: 0.2 });
		if (!reduce) void run('.intro-arcs path', { pathLength: [0, 1] }, { duration: 1.8, ease: EASE });

		const finish = () => {
			try {
				sessionStorage.setItem(INTRO_SEEN_KEY, '1');
			} catch {
				// nothing to remember with
			}
			root.classList.remove('intro-lock');
			if (!cancelled) setGone(true);
		};

		/** 2. THE WORDS: letters up to `count` come in, each rising a little as it appears **/
		const revealUpTo = (count: number, gap = 0) => {
			if (finished) return;
			const from = revealed;
			for (let index = from; index < Math.min(count, letterEls.length); index++) {
				const animation = reduce
					? animate(letterEls[index], { opacity: 1, y: 0 }, { duration: 0.4 })
					: animate(
							letterEls[index],
							{ opacity: [0, 1], y: ['0.35em', '0em'] },
							{ duration: 0.8, ease: EASE, delay: (index - from) * gap },
						);
				wordsDone = new Promise((resolve) => void animation.then(resolve));
			}
			revealed = Math.max(revealed, count);
		};
		const showWords = () => revealUpTo(letterEls.length, 0.05);

		/** 3. EXIT: the words go up, then the screen lifts off the page **/
		let leaving = false;
		const leave = async () => {
			if (finished || leaving) return;
			leaving = true;
			showWords();
			await wordsDone;
			await new Promise((resolve) => window.setTimeout(resolve, HOLD * 1000));
			if (finished) return;
			finished = true;
			cancelAnimationFrame(frame);
			if (reduce) {
				endIntro();
				await run(scope.current, { opacity: 0 }, { duration: 0.5 });
				finish();
				return;
			}
			// the sound fades out with the picture
			if (!video.muted) animate(video.volume, 0, { duration: 0.9, onUpdate: (volume) => (video.volume = volume) });
			await Promise.all([
				run(
					letterEls,
					{ opacity: 0, y: '-0.3em' },
					{ duration: 0.6, ease: IN_OUT, delay: (index: number) => index * 0.025 },
				),
				run('.intro-chrome', { opacity: 0 }, { duration: 0.4 }),
				run(video, { opacity: 0 }, { duration: 0.7, ease: IN_OUT, delay: 0.2 }),
			]);
			endIntro();
			await run(
				scope.current,
				{ clipPath: ['inset(0% 0% 0% 0%)', 'inset(0% 0% 100% 0%)'] },
				{ duration: 0.9, ease: IN_OUT },
			);
			finish();
		};

		/** 1. THE VIDEO: the bar follows it; the words wait for the turn; the end of the video ends the intro **/
		const still = () => {
			// no video: his last frame (the poster) with the words
			video.poster = POSTER;
			progress.set(100);
			showWords();
			timers.push(window.setTimeout(() => void leave(), 1200));
		};
		const onEnded = () => void leave();
		const stopUnlock = () => {
			window.removeEventListener('pointerdown', unlock);
			window.removeEventListener('keydown', unlock);
		};
		const unlock = (event: Event) => {
			// the sound button handles its own click
			if (event.target instanceof Element && event.target.closest('.intro-actions')) return;
			stopUnlock();
			if (finished) return;
			video.muted = false;
			video.volume = 1;
			setSound(true);
		};
		window.addEventListener('intro-sound-set', stopUnlock);
		if (reduce) {
			still();
		} else {
			const tick = () => {
				if (video.duration) progress.set(Math.min(100, (video.currentTime / video.duration) * 100));
				// one more letter with every step he takes towards his spot
				const share = (video.currentTime - WORDS_FROM) / (FACING - WORDS_FROM);
				if (share > 0) revealUpTo(Math.ceil(share * letterEls.length));
				frame = requestAnimationFrame(tick);
			};
			frame = requestAnimationFrame(tick);
			video.addEventListener('ended', onEnded);
			video.addEventListener('error', still);
			// with its sound from the start; most browsers refuse that before the visitor has clicked,
			// then it plays muted and the first click or key press anywhere turns the sound on
			video.muted = false;
			video
				.play()
				.then(() => {
					if (!cancelled) setSound(true);
				})
				.catch(() => {
					if (cancelled) return;
					video.muted = true;
					video.play().catch(() => {
						if (!cancelled) still();
					});
					window.addEventListener('pointerdown', unlock);
					window.addEventListener('keydown', unlock);
				});
			// a stalled download must not keep the visitor waiting
			timers.push(window.setTimeout(() => void leave(), STALL_LIMIT));
		}

		/** SKIP: fade straight to the page **/
		skipRef.current = async () => {
			if (finished) return;
			finished = true;
			cancelAnimationFrame(frame);
			video.pause();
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
			video.removeEventListener('ended', onEnded);
			video.removeEventListener('error', still);
			video.pause();
			window.removeEventListener('keydown', onKey);
			stopUnlock();
			window.removeEventListener('intro-sound-set', stopUnlock);
			root.classList.remove('intro-lock');
		};
	}, [admin, progress, run, scope]);

	/** HANDLERS **/
	const toggleSound = () => {
		const video = videoRef.current;
		if (!video) return;
		const on = !sound;
		video.muted = !on;
		video.volume = 1;
		setSound(on);
		// a click on the button settles it: no more turning the sound on by clicking elsewhere
		window.dispatchEvent(new Event('intro-sound-set'));
	};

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

			{/* the original walking video; it loads only when the intro actually plays */}
			<video
				ref={videoRef}
				className={'intro-video'}
				src={VIDEO}
				muted
				playsInline
				preload={'none'}
				aria-hidden={'true'}
			/>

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

			<p className={'intro-title'} aria-label={`${t('intro.hello')}, ${t('intro.im')} ${t('intro.name')}`}>
				<span className={'intro-line'} aria-hidden={'true'}>
					{letters(`${t('intro.hello')},`)}
				</span>
				<span className={'intro-line'} aria-hidden={'true'}>
					{letters(`${t('intro.im')} `)}
					<span className={'accent'}>{letters(t('intro.name'))}</span>
				</span>
			</p>

			<div className={'intro-actions intro-chrome'}>
				<button
					type={'button'}
					className={`intro-button intro-sound ${sound ? 'on' : ''}`}
					onClick={toggleSound}
					aria-pressed={sound}
					aria-label={t(sound ? 'intro.soundOff' : 'intro.soundOn')}
				>
					{sound ? <LuVolume2 /> : <LuVolumeX />}
					<span>{t(sound ? 'intro.soundOff' : 'intro.soundOn')}</span>
				</button>
				<button type={'button'} className={'intro-button'} onClick={() => skipRef.current()}>
					{t('intro.skip')}
				</button>
			</div>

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
