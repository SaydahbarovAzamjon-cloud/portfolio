import React from 'react';
import Image from 'next/image';
import { useTranslation } from 'next-i18next/pages';
import { Stack, Box } from '@mui/material';
import { motion, useReducedMotion } from 'motion/react';
import { LuArrowUpRight, LuEye, LuFileText, LuHeart } from 'react-icons/lu';
import { pageCount } from '../../config';
import { ArticleCategory } from '../../enums/article.enum';
import { JournalStats } from '../../types/article/article';
import { compactNumber } from '../../utils';
import ScrollRevealText from '../common/ScrollRevealText';
import { CATEGORIES } from './shared';
import peaks from '../../../public/img/experience-hero-bg.webp';

const EASE = [0.22, 1, 0.36, 1] as const;

interface JournalHeroProps {
	stats?: JournalStats;
	/** Opens the list below on one category. */
	onCategory: (category: ArticleCategory) => void;
}

const JournalHero = ({ stats, onCategory }: JournalHeroProps) => {
	const { t } = useTranslation('common');
	const reduceMotion = useReducedMotion();
	// real numbers only: the row stays hidden until something is published
	const numbers = stats?.totalArticles
		? [
				{ key: 'articles', icon: LuFileText, value: stats.totalArticles },
				{ key: 'views', icon: LuEye, value: stats.totalViews },
				{ key: 'likes', icon: LuHeart, value: stats.totalLikes },
			]
		: [];

	const rise = (delay: number, y: number = 30) => ({
		initial: { opacity: 0, y: reduceMotion ? 0 : y },
		animate: { opacity: 1, y: 0 },
		transition: { duration: 0.9, ease: EASE, delay },
	});

	return (
		<Stack component={'section'} className={'journal-hero'}>
			<Box className={'journal-hero-bg'} aria-hidden={'true'}>
				<Image src={peaks} alt={''} fill priority sizes={'60vw'} placeholder={'blur'} />
			</Box>

			<Box className={'journal-hero-main'}>
				<Box className={'journal-hero-intro'}>
					<motion.div className={'eyebrow'} {...rise(0.1, 16)}>
						<span>{t('journal.eyebrow')}</span>
						<span className={'line'} />
						<span className={'count'}>{pageCount('journal')}</span>
					</motion.div>
					<motion.h1
						className={'title'}
						initial={'hidden'}
						animate={'show'}
						transition={{ staggerChildren: 0.14, delayChildren: 0.2 }}
					>
						{[t('journal.title1'), t('journal.title2')].map((line, index) => (
							<span key={line} className={'title-mask'}>
								<motion.span
									className={`title-line ${index === 1 ? 'accent' : ''}`}
									variants={{ hidden: { y: reduceMotion ? '0%' : '105%' }, show: { y: '0%' } }}
									transition={{ duration: 1.1, ease: EASE }}
								>
									{line}
								</motion.span>
							</span>
						))}
					</motion.h1>
					{numbers.length > 0 && (
						<motion.div className={'journal-numbers'} {...rise(0.6, 16)}>
							{numbers.map((item) => {
								const Icon = item.icon;
								return (
									<span key={item.key} className={'journal-number'}>
										<Icon />
										<span>
											<strong>{compactNumber(item.value)}</strong>
											<small>{t(`journal.stat_${item.key}`)}</small>
										</span>
									</span>
								);
							})}
						</motion.div>
					)}
				</Box>
				<motion.div className={'journal-hero-text'} {...rise(0.45)}>
					<ScrollRevealText className={'text'} text={t('journal.text')} dim={0.3} />
				</motion.div>
			</Box>

			{/* the four categories; a click opens the list below on that category */}
			<Box className={'journal-categories'}>
				{CATEGORIES.map((category, index) => {
					const Icon = category.icon;
					return (
						<motion.button
							key={category.key}
							type={'button'}
							className={'journal-category'}
							onClick={() => onCategory(category.key)}
							initial={{ opacity: 0, y: reduceMotion ? 0 : 40 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.8, ease: EASE, delay: 0.5 + index * 0.1 }}
						>
							<span className={'category-icon'}>
								<Icon />
							</span>
							<span className={'category-text'}>
								<strong>{t(`journal.categories.${category.key}.name`)}</strong>
								<small>{t(`journal.categories.${category.key}.topics`)}</small>
							</span>
							<LuArrowUpRight className={'category-arrow'} />
						</motion.button>
					);
				})}
			</Box>
		</Stack>
	);
};

export default JournalHero;
