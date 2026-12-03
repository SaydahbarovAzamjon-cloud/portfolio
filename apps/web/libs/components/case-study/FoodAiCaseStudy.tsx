import React from 'react';
import Image from 'next/image';
import { useTranslation } from 'next-i18next/pages';
import { Stack, Box } from '@mui/material';
import { motion } from 'motion/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { IconType } from 'react-icons';
import {
	LuArrowRight,
	LuBookOpenCheck,
	LuBrainCircuit,
	LuChartColumn,
	LuCircleAlert,
	LuCircleUser,
	LuCpu,
	LuFlag,
	LuGauge,
	LuImage,
	LuImageUp,
	LuLayers,
	LuLayoutDashboard,
	LuLightbulb,
	LuMonitor,
	LuPercent,
	LuServer,
	LuSlidersHorizontal,
	LuSparkles,
	LuTarget,
	LuTimer,
	LuZap,
} from 'react-icons/lu';
import ScrollRise from '../common/ScrollRise';
import RichText from '../common/RichText';
import CountUp from '../common/CountUp';
import { CodeLink, Heading, useCaseList } from './shared';
import workspaceShot from '../../../public/img/projects/foodai/workspace.webp';
import analysisShot from '../../../public/img/projects/foodai/analysis.webp';
import curvesShot from '../../../public/img/projects/foodai/training-curves.webp';
import matrixShot from '../../../public/img/projects/foodai/confusion-matrix.webp';

const EASE = [0.22, 1, 0.36, 1] as const;
const K = 'caseStudy.foodai';

/** Proof in the public repo. */
const REPO = 'https://github.com/SaydahbarovAzamjon-cloud/food-type-ai/blob/main/food-type-ai-main';
const CODE = {
	predict: `${REPO}/app.py#L107`,
	timing: `${REPO}/app.py#L54`,
	augment: `${REPO}/run_lorem_clean.py#L128`,
	head: `${REPO}/run_lorem_clean.py#L147`,
	report: `${REPO}/outputs_clean/classification_report.txt`,
	training: `${REPO}/docs/TRAINING.md`,
};

const TLDR_ICONS: IconType[] = [LuTarget, LuCircleUser, LuLayers, LuChartColumn];
const STEP_ICONS: IconType[] = [LuImageUp, LuSlidersHorizontal, LuBrainCircuit, LuPercent, LuMonitor];
/** Dataset (dataset_clean/) and validation split (outputs_clean/classification_report.txt). */
const SPLIT = [
	{ key: 'train', value: 60 },
	{ key: 'val', value: 20 },
];
const RESULTS: { key: string; value: number; suffix?: string; decimals?: number; highlight?: boolean }[] = [
	{ key: 'accuracy', value: 100, suffix: '%', highlight: true },
	{ key: 'speed', value: 35.8, suffix: ' ms', decimals: 1 },
	{ key: 'classes', value: 2 },
];
const DASH_ICONS: IconType[] = [LuImageUp, LuImage, LuGauge, LuTimer];
/** FastAPI routes in app.py. */
const ENDPOINTS: [string, string][] = [
	['GET', '/'],
	['GET', '/api/health'],
	['POST', '/api/predict'],
	['GET', '/api/samples'],
	['GET', '/api/sample/{label}/{name}'],
];
const DECISION_ICONS: IconType[] = [LuCpu, LuSparkles, LuZap, LuLayoutDashboard];
const DECISION_CODE = [CODE.head, CODE.head, CODE.timing, CODE.predict];

const FoodAiCaseStudy = () => {
	const { t } = useTranslation('common');
	const list = useCaseList(K);
	const reduceMotion = useReducedMotion();
	const routeNotes = list('routes');

	return (
		<Stack className={'case-body'}>
			{/* TL;DR */}
			<ScrollRise className={'case-card case-tldr'} order={0}>
				{list('tldr').map((item, index) => {
					const Icon = TLDR_ICONS[index];
					const [title, text] = item.split('|');
					return (
						<span key={title} className={'tldr-item'}>
							<Icon />
							<strong>{title}</strong>
							<RichText as={'span'} text={text} />
						</span>
					);
				})}
			</ScrollRise>

			{/* problem → solution */}
			<Box className={'case-row two'}>
				<ScrollRise className={'case-card problem'} order={0}>
					<Heading icon={LuCircleAlert} text={t(`${K}.problemTitle`)} />
					<strong className={'solution-lead'}>{t(`${K}.problemLead`)}</strong>
					<RichText text={t(`${K}.problem`)} />
				</ScrollRise>
				<ScrollRise className={'case-card solution'} order={1}>
					<Heading icon={LuLightbulb} text={t(`${K}.solutionTitle`)} />
					<RichText text={t(`${K}.solution`)} />
				</ScrollRise>
			</Box>

			{/* how it works */}
			<ScrollRise className={'case-card case-pipeline'} order={0}>
				<Heading icon={LuBrainCircuit} text={t(`${K}.howTitle`)} />
				<Box className={'pipeline-steps'}>
					{list('steps').map((item, index) => {
						const Icon = STEP_ICONS[index];
						const [title, text] = item.split('|');
						return (
							<React.Fragment key={title}>
								{index > 0 && <LuArrowRight className={'flow-arrow'} />}
								<motion.span
									className={'pipeline-step'}
									initial={{ opacity: 0, y: reduceMotion ? 0 : 20 }}
									whileInView={{ opacity: 1, y: 0 }}
									viewport={{ once: true, amount: 0.6 }}
									transition={{ duration: 0.5, ease: EASE, delay: index * 0.1 }}
								>
									<b>{String(index + 1).padStart(2, '0')}</b>
									<strong>{title}</strong>
									<Icon className={'step-icon'} />
									<small>{text}</small>
								</motion.span>
							</React.Fragment>
						);
					})}
				</Box>
			</ScrollRise>

			{/* data & training, with the real charts from the repo */}
			<ScrollRise className={'case-card case-training'} order={0}>
				<Heading icon={LuLayers} text={t(`${K}.dataTitle`)} />
				<Box className={'training-grid'}>
					<Box>
						<RichText text={t(`${K}.dataLead`)} />
						<span className={'split-bar'}>
							{SPLIT.map((part, index) => (
								<motion.span
									key={part.key}
									className={`split-part part-${part.key === 'train' ? 'train' : 'val'}`}
									initial={{ flexGrow: reduceMotion ? part.value : 0.001 }}
									whileInView={{ flexGrow: part.value }}
									viewport={{ once: true, amount: 0.8 }}
									transition={{ duration: 0.9, ease: EASE, delay: index * 0.12 }}
								>
									<strong>{t(`${K}.split_${part.key}`)}</strong>
									<small>{t(`${K}.split_${part.key}Count`)}</small>
								</motion.span>
							))}
						</span>
						<span className={'check-row'}>
							{list('settings').map((item) => (
								<span key={item} className={'check-pill'}>
									<LuSlidersHorizontal />
									{item}
								</span>
							))}
						</span>
						<span className={'gate-links'}>
							<CodeLink href={CODE.augment} label={'augmentation'} />
							<CodeLink href={CODE.training} label={'TRAINING.md'} />
						</span>
					</Box>
					<figure className={'chart-figure'}>
						<span className={'case-shot framed'}>
							<Image src={curvesShot} alt={t(`${K}.curvesAlt`)} sizes={'(max-width: 1024px) 90vw, 36vw'} />
						</span>
						<figcaption>{t(`${K}.curvesCaption`)}</figcaption>
					</figure>
					<figure className={'chart-figure'}>
						<span className={'case-shot framed'}>
							<Image src={matrixShot} alt={t(`${K}.matrixAlt`)} sizes={'(max-width: 1024px) 90vw, 18vw'} />
						</span>
						<figcaption>{t(`${K}.matrixCaption`)}</figcaption>
					</figure>
				</Box>
			</ScrollRise>

			{/* results, honestly + the dashboard */}
			<Box className={'case-row two'}>
				<ScrollRise className={'case-card'} order={0}>
					<Heading icon={LuChartColumn} text={t(`${K}.resultsTitle`)} />
					<Box className={'result-tiles three'}>
						{RESULTS.map((result) => (
							<span key={result.key} className={`result-tile ${result.highlight ? 'highlight' : ''}`}>
								<strong>
									<CountUp value={result.value} suffix={result.suffix} decimals={result.decimals} />
								</strong>
								<small>{t(`${K}.result_${result.key}`)}</small>
							</span>
						))}
					</Box>
					<span className={'honest-card'}>
						<LuCircleAlert />
						<span>
							<strong>{t(`${K}.honestTitle`)}</strong>
							<RichText as={'span'} text={t(`${K}.honestText`)} />
						</span>
					</span>
					<CodeLink href={CODE.report} label={'classification_report.txt'} />
				</ScrollRise>

				<ScrollRise className={'case-card'} order={1}>
					<Heading icon={LuMonitor} text={t(`${K}.dashTitle`)} />
					<Box className={'dash-shots'}>
						<span className={'case-shot framed dark'}>
							<Image src={workspaceShot} alt={t(`${K}.workspaceAlt`)} sizes={'(max-width: 1024px) 90vw, 30vw'} />
						</span>
						<span className={'case-shot framed dark analysis'}>
							<Image src={analysisShot} alt={t(`${K}.analysisAlt`)} sizes={'200px'} />
						</span>
					</Box>
					<Box className={'admin-chips two-col'}>
						{list('dashFeatures').map((feature, index) => {
							const Icon = DASH_ICONS[index];
							return (
								<span key={feature} className={'admin-chip'}>
									<Icon />
									{feature}
								</span>
							);
						})}
					</Box>
				</ScrollRise>
			</Box>

			{/* API + decisions */}
			<Box className={'case-row api-row'}>
				<ScrollRise className={'case-card'} order={0}>
					<Heading icon={LuServer} text={t(`${K}.apiTitle`)} />
					<ul className={'endpoint-list'}>
						{ENDPOINTS.map(([method, route], index) => (
							<li key={route}>
								<b className={method.toLowerCase()}>{method}</b>
								<code>{route}</code>
								<small>{routeNotes[index]}</small>
							</li>
						))}
					</ul>
					<small className={'case-caption'}>{t(`${K}.apiCaption`)}</small>
					<CodeLink href={CODE.predict} label={'app.py'} />
				</ScrollRise>
				<ScrollRise className={'case-card'} order={1}>
					<Heading icon={LuBookOpenCheck} text={t(`${K}.decisionsTitle`)} />
					<Box className={'decision-grid two'}>
						{list('decisions').map((item, index) => {
							const Icon = DECISION_ICONS[index];
							const [title, text] = item.split('|');
							return (
								<span key={title} className={'decision-card'}>
									<Icon />
									<strong>{title}</strong>
									<RichText as={'span'} text={text} />
									<CodeLink href={DECISION_CODE[index]} label={t('caseStudy.fixora.viewCode')} />
								</span>
							);
						})}
					</Box>
				</ScrollRise>
			</Box>

			{/* limits & next */}
			<Box className={'case-row two'}>
				<ScrollRise className={'case-card'} order={0}>
					<Heading icon={LuFlag} text={t(`${K}.limitsTitle`)} />
					<ul className={'dot-list'}>
						{list('limits').map((item) => (
							<li key={item}>
								<RichText as={'span'} text={item} />
							</li>
						))}
					</ul>
				</ScrollRise>
				<ScrollRise className={'case-card'} order={1}>
					<Heading icon={LuTarget} text={t(`${K}.nextTitle`)} />
					<ul className={'dot-list'}>
						{list('next').map((item) => (
							<li key={item}>
								<RichText as={'span'} text={item} />
							</li>
						))}
					</ul>
				</ScrollRise>
			</Box>
		</Stack>
	);
};

export default FoodAiCaseStudy;
