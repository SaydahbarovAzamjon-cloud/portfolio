import React, { useRef } from 'react';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { useQuery } from '@apollo/client';
import { Stack, Box } from '@mui/material';
import { motion, useScroll, useTransform } from 'motion/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { LuBriefcaseBusiness, LuCpu, LuGraduationCap, LuLayers, LuRocket, LuZap } from 'react-icons/lu';
import { RiDoubleQuotesL } from 'react-icons/ri';
import { IconType } from 'react-icons';
import { GET_EDUCATIONS } from '../../../apollo/user/query';
import { DegreeType } from '../../enums/education.enum';
import { FALLBACK_EDUCATION } from '../../fallback';
import useExperiences from '../../hooks/useExperiences';
import { Education } from '../../types/education/education';
import { dunePath, formatMonth, localize } from '../../utils';
import CountUp from '../common/CountUp';
import ScrollRise from '../common/ScrollRise';
import ScrollRevealText from '../common/ScrollRevealText';

const EASE = [0.22, 1, 0.36, 1] as const;

/** A step on the timeline. The known ones keep their written text (about.journey.<key>...); new ones are built from the data. */
interface Step {
	id: string;
	icon: IconType;
	start: string;
	date: string;
	title: string;
	role: string;
	points: string[];
	future?: boolean;
}

/** Entries that have their own hand-written story in the locale files, and how many points it has. */
const KNOWN: { key: string; icon: IconType; bullets: number; match: (name: string, degree?: string) => boolean }[] = [
	{
		key: 'bachelor',
		icon: LuZap,
		bullets: 2,
		match: (name, degree) => degree === DegreeType.BACHELOR && /tashkent/i.test(name),
	},
	{ key: 'itc', icon: LuLayers, bullets: 3, match: (name) => name === 'ITC Global' },
	{ key: 'ngroup', icon: LuCpu, bullets: 3, match: (name) => name === 'NGroup' },
	{ key: 'inje', icon: LuGraduationCap, bullets: 2, match: (name) => /inje/i.test(name) },
];

/** The rising timeline curve (viewBox 1000 x 120): one function draws the line and places the pins. */
const curveY = (x: number) => 104 - 66 * Math.sin((x / 1000) * (Math.PI / 2));
const CURVE = Array.from({ length: 51 }, (_, index) => {
	const x = index * 20;
	return `${index === 0 ? 'M' : 'L'} ${x} ${curveY(x).toFixed(1)}`;
}).join(' ');

const WAVE_FAR = dunePath(
	60,
	[
		[22, 2, 0.9],
		[9, 5, 2.4],
	],
	160,
);
const WAVE_NEAR = dunePath(
	104,
	[
		[16, 3, 0.2],
		[7, 6, 1.1],
	],
	160,
);

const Journey = () => {
	const { t } = useTranslation('common');
	const reduceMotion = useReducedMotion();
	const { locale } = useRouter();
	const trackRef = useRef<HTMLDivElement>(null);

	/** DATA: degrees and jobs from the database (the CV while it is empty), oldest first, then what's next **/
	const experiences = useExperiences();
	const { data } = useQuery<{ getEducations: Education[] }>(GET_EDUCATIONS, { fetchPolicy: 'cache-first' });
	const educations = data?.getEducations.length ? data.getEducations : FALLBACK_EDUCATION;
	const range = (start: string, end?: string | null) =>
		`${formatMonth(start, locale)} – ${end ? formatMonth(end, locale) : t('experience.present')}`;
	const written = (key: string, bullets: number) => ({
		date: t(`about.journey.${key}Date`),
		title: t(`about.journey.${key}Title`),
		role: t(`about.journey.${key}Role`),
		points: Array.from({ length: bullets }, (_, bullet) => t(`about.journey.${key}Point${bullet + 1}`)),
	});
	const steps: Step[] = [
		...educations.map((item): Step => {
			const name = localize(item.institution, 'en');
			const known = KNOWN.find((entry) => entry.match(name, item.degree));
			if (known) return { id: item._id, icon: known.icon, start: item.startDate, ...written(known.key, known.bullets) };
			const degree =
				item.degree === DegreeType.MASTER
					? t('about.education.master')
					: item.degree === DegreeType.BACHELOR
						? t('about.education.bachelor')
						: t('about.education.other');
			const subject = localize(item.major ?? item.program, locale);
			return {
				id: item._id,
				icon: LuGraduationCap,
				start: item.startDate,
				date: range(item.startDate, item.endDate),
				title: localize(item.institution, locale),
				role: subject ? `${degree}, ${subject}` : degree,
				points: [localize(item.qualification, locale), localize(item.location, locale)].filter(Boolean),
			};
		}),
		...experiences.map((item): Step => {
			const known = KNOWN.find((entry) => entry.match(item.company));
			if (known) return { id: item._id, icon: known.icon, start: item.startDate, ...written(known.key, known.bullets) };
			return {
				id: item._id,
				icon: LuBriefcaseBusiness,
				start: item.startDate,
				date: range(item.startDate, item.endDate),
				title: item.company,
				role: localize(item.role, locale),
				points: item.responsibilities.slice(0, 3).map((point) => localize(point, locale)),
			};
		}),
	].sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
	steps.push({ id: 'future', icon: LuRocket, start: '', future: true, ...written('future', 2) });

	// pins over the middle of each column
	const pinX = steps.map((_, index) => ((index + 0.5) * 1000) / steps.length);
	const stats = [
		{ key: 'years', value: 3, suffix: '+', text: t('about.journey.yearsText') },
		{
			key: 'companies',
			value: experiences.length,
			text: experiences.map((item) => item.company).join(' & '),
		},
		{ key: 'projects', value: 4, text: t('about.journey.projectsText') },
	];

	/** SCROLL MOTION: the line draws itself from left to right as the timeline comes up **/
	const { scrollYProgress } = useScroll({ target: trackRef, offset: ['start 0.9', 'start 0.35'] });
	const lineLength = useTransform(scrollYProgress, [0, 1], [reduceMotion ? 1 : 0, 1]);

	const reveal = (delay: number, y: number = 30) => ({
		initial: { opacity: 0, y: reduceMotion ? 0 : y },
		whileInView: { opacity: 1, y: 0 },
		viewport: { once: true, amount: 0.3 },
		transition: { duration: 0.9, ease: EASE, delay },
	});

	return (
		<Stack component={'section'} id={'journey'} className={'journey'}>
			<Stack className={'journey-head'}>
				<Stack className={'head-left'}>
					<ScrollRise className={'eyebrow'} order={0}>
						<span className={'dot'} />
						<span className={'label'}>{t('about.journey.eyebrow')}</span>
						<span className={'line'} />
					</ScrollRise>
					<ScrollRise order={1}>
						<motion.h2
							className={'title'}
							initial={'hidden'}
							whileInView={'show'}
							viewport={{ once: true, amount: 0.5 }}
							transition={{ staggerChildren: 0.1 }}
						>
							{[t('about.journey.title1'), t('about.journey.title2')].map((word, index) => (
								<span key={word} className={'title-mask'}>
									<motion.span
										className={`title-line ${index === 1 ? 'accent' : ''}`}
										variants={{ hidden: { y: reduceMotion ? '0%' : '105%' }, show: { y: '0%' } }}
										transition={{ duration: 1, ease: EASE }}
									>
										{word}
									</motion.span>
								</span>
							))}
						</motion.h2>
					</ScrollRise>
				</Stack>
				<ScrollRise order={2}>
					<ScrollRevealText className={'head-text'} text={t('about.journey.intro')} />
				</ScrollRise>
			</Stack>

			{/* rising line with a pin and a date above every step */}
			<Box className={'timeline-track'} ref={trackRef}>
				<svg className={'track-line'} viewBox={'0 0 1000 120'} preserveAspectRatio={'none'} aria-hidden={'true'}>
					<path className={'track-base'} d={CURVE} />
					<motion.path className={'track-fill'} d={CURVE} style={{ pathLength: lineLength }} />
				</svg>
				{steps.map((step, index) => (
					<motion.span
						key={step.id}
						className={`pin ${step.future ? 'future' : ''}`}
						style={{ left: `${pinX[index] / 10}%`, top: `${(curveY(pinX[index]) / 120) * 100}%` }}
						initial={{ opacity: 0, scale: reduceMotion ? 1 : 0 }}
						whileInView={{ opacity: 1, scale: 1 }}
						viewport={{ once: true, amount: 1 }}
						transition={{ duration: 0.6, ease: EASE, delay: 0.25 + index * 0.18 }}
					/>
				))}
			</Box>

			<Box className={'timeline-steps'} style={{ '--steps': steps.length } as React.CSSProperties}>
				{steps.map((step, index) => {
					const Icon = step.icon;
					return (
						<motion.article
							key={step.id}
							className={`step ${step.future ? 'future' : ''}`}
							initial={{ opacity: 0, y: reduceMotion ? 0 : 50 }}
							whileInView={{ opacity: 1, y: 0 }}
							viewport={{ once: true, amount: 0.25 }}
							transition={{ duration: 0.9, ease: EASE, delay: 0.1 + index * 0.12 }}
						>
							<span className={'date'}>{step.date}</span>
							<span className={'icon'}>
								<Icon />
							</span>
							<h3 className={'step-title'}>{step.title}</h3>
							<strong className={'step-role'}>{step.role}</strong>
							<ul className={'step-list'}>
								{step.points.map((point) => (
									<li key={point}>{point}</li>
								))}
							</ul>
						</motion.article>
					);
				})}
			</Box>

			<Box className={'journey-stats'}>
				{stats.map((stat, index) => (
					<motion.div key={stat.key} className={'stat'} {...reveal(0.1 + index * 0.1, 24)}>
						<strong>
							<CountUp value={stat.value} suffix={stat.suffix} />
							<span>{t(`about.journey.${stat.key}Label`)}</span>
						</strong>
						<small>{stat.text}</small>
					</motion.div>
				))}
				<motion.div className={'journey-quote'} {...reveal(0.4, 24)}>
					<RiDoubleQuotesL className={'quote-mark'} />
					<ScrollRevealText text={`${t('about.journey.quote1')} *${t('about.journey.quote2')}*`} />
					<svg className={'quote-swoosh'} viewBox={'0 0 300 20'} preserveAspectRatio={'none'} aria-hidden={'true'}>
						<motion.path
							d={'M 4 14 C 80 4, 200 2, 296 10'}
							initial={{ pathLength: reduceMotion ? 1 : 0 }}
							whileInView={{ pathLength: 1 }}
							viewport={{ once: true }}
							transition={{ duration: 1.2, ease: EASE, delay: 0.7 }}
						/>
					</svg>
				</motion.div>
			</Box>

			{/* waves along the bottom, drifting like the footer dunes */}
			<svg className={'journey-waves'} viewBox={'0 0 2100 160'} preserveAspectRatio={'none'} aria-hidden={'true'}>
				<path className={'dune wave-far'} d={WAVE_FAR} />
				<path className={'dune wave-near'} d={WAVE_NEAR} />
			</svg>
		</Stack>
	);
};

export default Journey;
