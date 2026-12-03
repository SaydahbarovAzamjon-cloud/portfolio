import React from 'react';
import Image from 'next/image';
import { useTranslation } from 'next-i18next/pages';
import { Box } from '@mui/material';
import { motion } from 'motion/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { LuArrowRight, LuArrowUpRight, LuFileText } from 'react-icons/lu';
import { ArticleCategory } from '../../enums/article.enum';
import { JournalStats } from '../../types/article/article';
import ScrollRise from '../common/ScrollRise';
import ScrollRevealText from '../common/ScrollRevealText';
import { CATEGORIES } from './shared';
import peaks from '../../../public/img/experience-hero-bg.webp';

const EASE = [0.22, 1, 0.36, 1] as const;

interface JournalTopicsProps {
	stats?: JournalStats;
	/** Opens the list below on one category, or on all of them. */
	onCategory: (category: ArticleCategory | null) => void;
}

/** "Explore by Topic": one big card per category with its real article count. */
const JournalTopics = ({ stats, onCategory }: JournalTopicsProps) => {
	const { t } = useTranslation('common');
	const reduceMotion = useReducedMotion();
	const counts = new Map(stats?.categories.map((item) => [item.category, item.count]));

	return (
		<Box component={'section'} className={'journal-topics'}>
			<ScrollRise className={'topics-head'} order={0}>
				<span className={'topics-intro'}>
					<span className={'eyebrow'}>
						<span>{t('journal.topicsEyebrow')}</span>
						<span className={'line'} />
					</span>
					<h2>
						{t('journal.topicsTitle1')} <span className={'accent'}>{t('journal.topicsTitle2')}</span>
					</h2>
				</span>
				<span className={'topics-text'}>
					<ScrollRevealText className={'text'} text={t('journal.topicsText')} dim={0.3} />
				</span>
				<button type={'button'} className={'topics-all'} onClick={() => onCategory(null)}>
					{t('journal.viewAll')}
					<LuArrowRight />
				</button>
			</ScrollRise>

			<Box className={'topics-grid'}>
				{CATEGORIES.map((category, index) => {
					const Icon = category.icon;
					const count = counts.get(category.key) ?? 0;
					return (
						<motion.button
							key={category.key}
							type={'button'}
							className={'topic-card'}
							onClick={() => onCategory(category.key)}
							initial={{ opacity: 0, y: reduceMotion ? 0 : 60 }}
							whileInView={{ opacity: 1, y: 0 }}
							viewport={{ once: true, amount: 0.3 }}
							transition={{ duration: 0.9, ease: EASE, delay: index * 0.1 }}
						>
							<span className={'topic-icon'}>
								<Icon />
							</span>
							<strong>{t(`journal.categories.${category.key}.name`)}</strong>
							<small>{t(`journal.categories.${category.key}.topics`)}</small>
							{/* peaks with the category's icon glowing over them */}
							<span className={'topic-art'} aria-hidden={'true'}>
								<Image src={peaks} alt={''} fill sizes={'(max-width: 1024px) 90vw, 25vw'} placeholder={'blur'} />
								<Icon className={'topic-glow'} />
							</span>
							<span className={'topic-foot'}>
								<span className={'topic-count'}>
									<LuFileText />
									{count > 0 ? t('journal.articleCount', { count }) : t('journal.comingSoon')}
								</span>
								<span className={'topic-arrow'}>
									<LuArrowUpRight />
								</span>
							</span>
						</motion.button>
					);
				})}
			</Box>
		</Box>
	);
};

export default JournalTopics;
