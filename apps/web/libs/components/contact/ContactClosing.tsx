import React, { useRef } from 'react';
import Image from 'next/image';
import { useTranslation } from 'next-i18next/pages';
import { Box } from '@mui/material';
import { motion, useMotionValue, useScroll, useSpring, useTransform } from 'motion/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { LuArrowUpRight, LuSend } from 'react-icons/lu';
import ScrollRevealText from '../common/ScrollRevealText';
import peaks from '../../../public/img/experience-hero-bg.webp';

const EASE = [0.22, 1, 0.36, 1] as const;
const SPRING = { stiffness: 80, damping: 18, mass: 0.6 };
/** Embers rising from the peaks: left (%), size (px), duration and delay (s). Fixed, so server and browser agree. */
const EMBERS = [
	[6, 4, 9, 0],
	[13, 6, 11, 3.2],
	[21, 3, 8, 5.1],
	[28, 5, 12, 1.4],
	[36, 3, 9, 6.8],
	[44, 6, 13, 2.2],
	[51, 4, 10, 7.5],
	[58, 3, 8, 0.8],
	[64, 5, 11, 4.4],
	[71, 4, 9, 2.9],
	[78, 6, 12, 6.1],
	[85, 3, 10, 1.1],
	[91, 5, 11, 5.6],
	[96, 4, 9, 3.7],
];

/** "Let's Build Something Great Together.": the last word of the site, with a way to start talking. */
const ContactClosing = () => {
	const { t } = useTranslation('common');
	const reduceMotion = useReducedMotion();
	const ref = useRef<HTMLElement>(null);

	// the peaks rise and the sun brightens as the section scrolls in
	const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end end'] });
	const peaksY = useTransform(scrollYProgress, [0, 1], reduceMotion ? ['0%', '0%'] : ['18%', '0%']);
	const sunScale = useTransform(scrollYProgress, [0, 1], reduceMotion ? [1, 1] : [0.6, 1.15]);
	const sunOpacity = useTransform(scrollYProgress, [0.2, 1], [0.3, 1]);

	// the cursor tilts the title and pulls the orbit the other way: a little depth
	const pointerX = useMotionValue(0);
	const pointerY = useMotionValue(0);
	const tiltX = useSpring(useTransform(pointerY, [-0.5, 0.5], [6, -6]), SPRING);
	const tiltY = useSpring(useTransform(pointerX, [-0.5, 0.5], [-8, 8]), SPRING);
	const orbitX = useSpring(useTransform(pointerX, [-0.5, 0.5], [30, -30]), SPRING);
	const orbitY = useSpring(useTransform(pointerY, [-0.5, 0.5], [18, -18]), SPRING);
	// the button leans toward the cursor while it is over it
	const magnetX = useSpring(0, { stiffness: 200, damping: 14 });
	const magnetY = useSpring(0, { stiffness: 200, damping: 14 });

	const lines = [t('contact.closing.title1'), t('contact.closing.title2'), t('contact.closing.title3')];

	/** HANDLERS **/
	const followPointer = (event: React.PointerEvent<HTMLElement>) => {
		if (reduceMotion || event.pointerType !== 'mouse') return;
		const box = event.currentTarget.getBoundingClientRect();
		pointerX.set((event.clientX - box.left) / box.width - 0.5);
		pointerY.set((event.clientY - box.top) / box.height - 0.5);
	};
	const resetPointer = () => {
		pointerX.set(0);
		pointerY.set(0);
	};
	const pullButton = (event: React.PointerEvent<HTMLButtonElement>) => {
		if (reduceMotion || event.pointerType !== 'mouse') return;
		const box = event.currentTarget.getBoundingClientRect();
		magnetX.set((event.clientX - box.left - box.width / 2) * 0.25);
		magnetY.set((event.clientY - box.top - box.height / 2) * 0.35);
	};
	const releaseButton = () => {
		magnetX.set(0);
		magnetY.set(0);
	};

	const getInTouch = () => {
		document.getElementById('contact-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	};

	return (
		<Box
			component={'section'}
			ref={ref}
			className={'contact-closing'}
			onPointerMove={followPointer}
			onPointerLeave={resetPointer}
		>
			<motion.span className={'closing-sun'} style={{ scale: sunScale, opacity: sunOpacity }} aria-hidden={'true'} />
			<motion.span className={'closing-peaks'} style={{ y: peaksY }} aria-hidden={'true'}>
				<Image src={peaks} alt={''} fill sizes={'100vw'} placeholder={'blur'} />
			</motion.span>
			{/* embers drifting up out of the peaks */}
			{!reduceMotion && (
				<span className={'closing-embers'} aria-hidden={'true'}>
					{EMBERS.map(([left, size, duration, delay]) => (
						<i
							key={left}
							style={{
								left: `${left}%`,
								width: size * 1.6,
								height: size * 1.6,
								animationDuration: `${duration}s`,
								animationDelay: `${-delay}s`,
							}}
						/>
					))}
				</span>
			)}

			<Box className={'closing-main'}>
				<motion.span
					className={'info-eyebrow closing-eyebrow'}
					initial={{ opacity: 0, y: reduceMotion ? 0 : 16 }}
					whileInView={{ opacity: 1, y: 0 }}
					viewport={{ once: true, amount: 0.8 }}
					transition={{ duration: 0.8, ease: EASE }}
				>
					<b>04</b>
					<span className={'line'} />
					{t('contact.closing.eyebrow')}
				</motion.span>

				<motion.div className={'closing-title-wrap'} style={{ rotateX: tiltX, rotateY: tiltY }}>
					{/* a glowing orbit around the title, two sparks running along it */}
					<motion.svg
						className={'closing-orbit'}
						style={{ x: orbitX, y: orbitY }}
						viewBox={'0 0 1000 400'}
						preserveAspectRatio={'none'}
						aria-hidden={'true'}
					>
						<defs>
							<radialGradient id={'closing-spark'}>
								<stop offset={'0%'} stopColor={'#ffffff'} />
								<stop offset={'40%'} stopColor={'#fff1e0'} stopOpacity={0.9} />
								<stop offset={'100%'} stopColor={'#ffb27a'} stopOpacity={0} />
							</radialGradient>
						</defs>
						<motion.ellipse
							id={'closing-orbit-path'}
							cx={500}
							cy={200}
							rx={480}
							ry={150}
							initial={{ pathLength: reduceMotion ? 1 : 0, opacity: 0 }}
							whileInView={{ pathLength: 1, opacity: 1 }}
							viewport={{ once: true, amount: 0.5 }}
							transition={{ duration: 2.2, ease: EASE }}
						/>
						{!reduceMotion &&
							[0, 0.5].map((offset) => (
								<circle key={offset} r={16} fill={'url(#closing-spark)'}>
									<animateMotion dur={'9s'} begin={`${-offset * 9}s`} repeatCount={'indefinite'}>
										<mpath href={'#closing-orbit-path'} />
									</animateMotion>
								</circle>
							))}
					</motion.svg>

					{/* three little rays that burst out when the title arrives */}
					<span className={'closing-burst'} aria-hidden={'true'}>
						{[0, 1, 2].map((index) => (
							<motion.i
								key={index}
								initial={{ scaleY: reduceMotion ? 1 : 0, opacity: reduceMotion ? 1 : 0 }}
								whileInView={{ scaleY: 1, opacity: 1 }}
								viewport={{ once: true }}
								transition={{ duration: 0.5, ease: EASE, delay: 1.1 + index * 0.08 }}
							/>
						))}
					</span>

					{/* the title starts the reveal: the words themselves sit hidden below their masks */}
					<motion.h2
						className={'closing-title'}
						initial={'hidden'}
						whileInView={'show'}
						viewport={{ once: true, amount: 0.4 }}
					>
						{lines.map((line, lineIndex) => (
							<span key={line} className={`closing-line ${lineIndex === 2 ? 'accent' : ''}`}>
								{line.split(' ').map((word, wordIndex) => (
									<span key={`${word}-${wordIndex}`} className={'closing-mask'}>
										<motion.span
											className={'closing-word'}
											variants={{
												hidden: { y: reduceMotion ? '0%' : '110%', rotate: reduceMotion ? 0 : 6 },
												show: { y: '0%', rotate: 0 },
											}}
											transition={{ duration: 1, ease: EASE, delay: lineIndex * 0.18 + wordIndex * 0.08 }}
										>
											{word}
										</motion.span>
									</span>
								))}
							</span>
						))}
					</motion.h2>
					<svg className={'closing-stroke'} viewBox={'0 0 400 30'} preserveAspectRatio={'none'} aria-hidden={'true'}>
						<motion.path
							d={'M 10 24 C 120 14, 260 8, 390 6 M 210 22 C 280 16, 340 14, 380 12'}
							initial={{ pathLength: reduceMotion ? 1 : 0 }}
							whileInView={{ pathLength: 1 }}
							viewport={{ once: true }}
							transition={{ duration: 1, ease: EASE, delay: 0.9 }}
						/>
					</svg>
				</motion.div>

				<Box className={'closing-text'}>
					<ScrollRevealText className={'text'} text={t('contact.closing.text')} dim={0.3} />
				</Box>

				<motion.button
					type={'button'}
					className={'closing-button'}
					onClick={getInTouch}
					initial={{ opacity: 0, y: reduceMotion ? 0 : 24, scale: reduceMotion ? 1 : 0.92 }}
					whileInView={{ opacity: 1, y: 0, scale: 1 }}
					viewport={{ once: true, amount: 0.8 }}
					transition={{ duration: 0.8, ease: EASE, delay: 0.3 }}
					style={{ x: magnetX, y: magnetY }}
					onPointerMove={pullButton}
					onPointerLeave={releaseButton}
					whileHover={reduceMotion ? undefined : { scale: 1.04 }}
					whileTap={reduceMotion ? undefined : { scale: 0.97 }}
				>
					<span className={'button-shine'} aria-hidden={'true'} />
					<LuSend />
					{t('contact.closing.button')}
					<LuArrowUpRight />
				</motion.button>
			</Box>
		</Box>
	);
};

export default ContactClosing;
