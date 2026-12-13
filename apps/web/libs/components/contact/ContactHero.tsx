import React from 'react';
import Image from 'next/image';
import { useTranslation } from 'next-i18next/pages';
import { Box, Stack } from '@mui/material';
import { useQuery } from '@apollo/client';
import { motion } from 'motion/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { IconType } from 'react-icons';
import { LuArrowUpRight, LuCalendarDays, LuCodeXml, LuHandshake, LuSend, LuUsers } from 'react-icons/lu';
import { GET_PROFILE } from '../../../apollo/user/query';
import { pageCount } from '../../config';
import { FALLBACK_CONTACT } from '../../fallback';
import { Profile } from '../../types/profile/profile';
import ScrollRevealText from '../common/ScrollRevealText';
import portrait from '../../../public/img/contact/contact-portrait.webp';
import peaks from '../../../public/img/experience-hero-bg.webp';

const EASE = [0.22, 1, 0.36, 1] as const;

/** What people usually write about (text in contact.hero.<key>). */
const REASONS: { key: string; icon: IconType }[] = [
	{ key: 'project', icon: LuCodeXml },
	{ key: 'opportunity', icon: LuUsers },
	{ key: 'collaborate', icon: LuHandshake },
];

const ContactHero = () => {
	const { t } = useTranslation('common');
	const reduceMotion = useReducedMotion();

	/** APOLLO REQUESTS **/
	const { data } = useQuery<{ getProfile: Profile }>(GET_PROFILE, { fetchPolicy: 'cache-first' });
	const email = data?.getProfile?.contactEmail || FALLBACK_CONTACT.email;
	const uploaded = data?.getProfile?.images?.contactPortrait;

	/** HANDLERS **/
	// the form further down the page, or straight to email while there is none
	const getInTouch = (event: React.MouseEvent<HTMLAnchorElement>) => {
		const form = document.getElementById('contact-form') ?? document.getElementById('contact-info');
		if (!form) return;
		event.preventDefault();
		form.scrollIntoView({ behavior: 'smooth', block: 'start' });
	};

	const rise = (delay: number, y: number = 30) => ({
		initial: { opacity: 0, y: reduceMotion ? 0 : y },
		animate: { opacity: 1, y: 0 },
		transition: { duration: 0.9, ease: EASE, delay },
	});

	return (
		<Stack component={'section'} className={'contact-hero'}>
			<Box className={'contact-hero-main'}>
				{/* left: the invitation */}
				<Box className={'contact-intro'}>
					<motion.div className={'eyebrow'} {...rise(0.1, 16)}>
						<LuSend />
						<span>{t('contact.hero.eyebrow')}</span>
						<span className={'line'} />
						<span className={'count'}>{pageCount('contact')}</span>
					</motion.div>

					<motion.h1
						className={'title'}
						initial={'hidden'}
						animate={'show'}
						transition={{ staggerChildren: 0.14, delayChildren: 0.2 }}
					>
						{[t('contact.hero.title1'), t('contact.hero.title2'), t('contact.hero.title3')].map((line, index) => (
							<span key={line} className={'title-mask'}>
								<motion.span
									className={`title-line ${index === 2 ? 'accent' : ''}`}
									variants={{ hidden: { y: reduceMotion ? '0%' : '105%' }, show: { y: '0%' } }}
									transition={{ duration: 1.1, ease: EASE }}
								>
									{line}
								</motion.span>
							</span>
						))}
						{/* a brush stroke drawn under the last line */}
						<svg className={'title-stroke'} viewBox={'0 0 600 40'} preserveAspectRatio={'none'} aria-hidden={'true'}>
							<motion.path
								d={'M 10 22 C 120 8, 300 6, 590 14 M 300 16 C 380 18, 420 34, 340 32'}
								initial={{ pathLength: reduceMotion ? 1 : 0 }}
								animate={{ pathLength: 1 }}
								transition={{ duration: 1.2, ease: EASE, delay: 0.9 }}
							/>
						</svg>
					</motion.h1>

					<motion.div {...rise(0.55)}>
						<ScrollRevealText className={'text'} text={t('contact.hero.text')} dim={0.35} />
					</motion.div>

					<motion.div className={'contact-buttons'} {...rise(0.7, 16)}>
						<a href={`mailto:${email}`} className={'button-primary'} onClick={getInTouch}>
							<LuSend />
							{t('contact.hero.touch')}
							<LuArrowUpRight />
						</a>
						<a
							href={`mailto:${email}?subject=${encodeURIComponent(t('contact.hero.callSubject'))}`}
							className={'button-light'}
						>
							<LuCalendarDays />
							{t('contact.hero.call')}
							<LuArrowUpRight />
						</a>
					</motion.div>

					<motion.div className={'contact-reasons'} {...rise(0.85, 16)}>
						{REASONS.map((reason) => {
							const Icon = reason.icon;
							return (
								<span key={reason.key}>
									<span className={'reason-icon'}>
										<Icon />
									</span>
									{t(`contact.hero.${reason.key}`)}
								</span>
							);
						})}
					</motion.div>
				</Box>

				{/* right: the photo on a glass panel, peaks and an orbit behind */}
				<Box className={'contact-visual'} aria-hidden={'true'}>
					<span className={'visual-peaks'}>
						<Image src={peaks} alt={''} fill sizes={'55vw'} placeholder={'blur'} priority />
					</span>
					<motion.span
						className={'visual-panel'}
						initial={{ opacity: 0, rotate: reduceMotion ? -6 : 0, scale: reduceMotion ? 1 : 0.9 }}
						animate={{ opacity: 1, rotate: -6, scale: 1 }}
						transition={{ duration: 1.2, ease: EASE, delay: 0.2 }}
					/>
					<svg className={'visual-orbit'} viewBox={'0 0 600 400'} preserveAspectRatio={'none'}>
						<ellipse id={'contact-orbit'} cx={300} cy={200} rx={290} ry={120} />
						{!reduceMotion && (
							<circle r={6} fill={'#ff7a1a'}>
								<animateMotion dur={'10s'} repeatCount={'indefinite'}>
									<mpath href={'#contact-orbit'} />
								</animateMotion>
							</circle>
						)}
					</svg>
					{/* a few strokes by the head (phones only) */}
					<span className={'visual-strokes'} />
					<motion.span
						className={'visual-person'}
						initial={{ opacity: 0, y: reduceMotion ? 0 : 40 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 1.1, ease: EASE, delay: 0.35 }}
					>
						<Image src={uploaded?.url ?? portrait} alt={''} fill priority sizes={'(max-width: 1024px) 70vw, 30vw'} />
					</motion.span>
				</Box>
			</Box>
		</Stack>
	);
};

export default ContactHero;
