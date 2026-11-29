import React, { useRef } from 'react';
import Image from 'next/image';
import { useTranslation } from 'next-i18next/pages';
import { Box } from '@mui/material';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { LuArrowUpRight, LuSend } from 'react-icons/lu';
import ScrollRevealText from '../common/ScrollRevealText';
import peaks from '../../../public/img/experience-hero-bg.webp';

const EASE = [0.22, 1, 0.36, 1] as const;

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

	const lines = [t('contact.closing.title1'), t('contact.closing.title2'), t('contact.closing.title3')];

	/** HANDLERS **/
	const getInTouch = () => {
		document.getElementById('contact-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	};

	return (
		<Box component={'section'} ref={ref} className={'contact-closing'}>
			<motion.span className={'closing-sun'} style={{ scale: sunScale, opacity: sunOpacity }} aria-hidden={'true'} />
			<motion.span className={'closing-peaks'} style={{ y: peaksY }} aria-hidden={'true'}>
				<Image src={peaks} alt={''} fill sizes={'100vw'} placeholder={'blur'} />
			</motion.span>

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

				<Box className={'closing-title-wrap'}>
					{/* a glowing orbit around the title, two sparks running along it */}
					<svg className={'closing-orbit'} viewBox={'0 0 1000 400'} preserveAspectRatio={'none'} aria-hidden={'true'}>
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
					</svg>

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
				</Box>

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
