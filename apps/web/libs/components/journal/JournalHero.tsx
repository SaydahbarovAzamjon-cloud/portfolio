import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { Stack, Box, useMediaQuery } from '@mui/material';
import { useQuery } from '@apollo/client';
import { motion } from 'motion/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import {
	LuArrowRight,
	LuArrowUpRight,
	LuEye,
	LuFeather,
	LuFileText,
	LuFlame,
	LuHeart,
	LuMessageSquare,
	LuPointer,
} from 'react-icons/lu';
import { GET_ARTICLES } from '../../../apollo/user/query';
import { pageCount } from '../../config';
import { ArticleCategory, ArticleSort } from '../../enums/article.enum';
import { Article, Articles, JournalStats } from '../../types/article/article';
import { compactNumber, localize } from '../../utils';
import ScrollRevealText from '../common/ScrollRevealText';
import { ArticleCover, CATEGORIES } from './shared';
import peaks from '../../../public/img/experience-hero-bg.webp';

const EASE = [0.22, 1, 0.36, 1] as const;
/** The fanned cards behind the front one: rotation, shift right and down (px). */
const FAN = [
	{ rotate: -8, x: 0, y: 0 },
	{ rotate: -2, x: 150, y: 10 },
	{ rotate: 5, x: 290, y: 40 },
	{ rotate: 12, x: 420, y: 90 },
];
/** Phones: the front card in the middle, one card peeking out on each side (the fourth is hidden). */
const FAN_PHONE = [
	{ rotate: 0, x: 0, y: 0 },
	{ rotate: -8, x: -62, y: 22 },
	{ rotate: 8, x: 62, y: 22 },
	{ rotate: 0, x: 0, y: 30 },
];

interface JournalHeroProps {
	stats?: JournalStats;
	/** Opens the list below (all articles). */
	onCategory: (category: ArticleCategory | null) => void;
}

const JournalHero = ({ stats, onCategory }: JournalHeroProps) => {
	const { t } = useTranslation('common');
	const { locale } = useRouter();
	const reduceMotion = useReducedMotion();
	const isPhone = useMediaQuery('(max-width: 768px)');
	const fan = isPhone ? FAN_PHONE : FAN;
	// real numbers only: the row stays hidden until something is published
	const numbers = stats?.totalArticles
		? [
				{ key: 'articles', icon: LuFileText, value: stats.totalArticles },
				{ key: 'views', icon: LuEye, value: stats.totalViews },
				{ key: 'likes', icon: LuHeart, value: stats.totalLikes },
			]
		: [];
	// the card clicked to the front; none yet = the most popular article overall
	const [picked, setPicked] = useState<ArticleCategory | null>(null);

	/** APOLLO REQUESTS **/
	// most likes + comments (in the picked category), sorted by the API
	const { data } = useQuery<{ getArticles: Articles }>(GET_ARTICLES, {
		variables: { input: { sort: ArticleSort.MOST_ENGAGED, limit: 1, ...(picked ? { category: picked } : {}) } },
		fetchPolicy: 'cache-and-network',
	});
	const top = data?.getArticles.list[0];
	const front = picked ?? top?.category ?? ArticleCategory.DEVELOPMENT;
	const featured: Article | undefined = top?.category === front ? top : undefined;
	const order = [front, ...CATEGORIES.map((item) => item.key).filter((key) => key !== front)];

	const rise = (delay: number, y: number = 30) => ({
		initial: { opacity: 0, y: reduceMotion ? 0 : y },
		animate: { opacity: 1, y: 0 },
		transition: { duration: 0.9, ease: EASE, delay },
	});

	return (
		<Stack component={'section'} className={'journal-hero'}>
			<Box className={'journal-hero-bg'} aria-hidden={'true'}>
				<Image src={peaks} alt={''} fill priority sizes={'100vw'} placeholder={'blur'} />
			</Box>

			<Box className={'journal-hero-main'}>
				{/* left: title, text, numbers */}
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
					<motion.div {...rise(0.45)}>
						<ScrollRevealText className={'text'} text={t('journal.text')} dim={0.3} />
					</motion.div>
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
					<motion.div className={'journal-buttons'} {...rise(0.75, 16)}>
						<button type={'button'} className={'journal-explore'} onClick={() => onCategory(null)}>
							{t('journal.explore')}
							<LuArrowRight />
						</button>
					</motion.div>
				</Box>

				{/* right: one card per category, fanned out; the front one is the featured article */}
				<Box className={'journal-fan'}>
					{order
						.map((key, index) => ({ key, index }))
						.reverse()
						.map(({ key, index }) => {
							const Icon = CATEGORIES.find((item) => item.key === key)?.icon ?? LuFeather;
							const place = fan[index];
							const isFront = index === 0;
							return (
								<motion.div
									key={key}
									className={`fan-card ${isFront ? 'front' : ''}`}
									style={{ zIndex: FAN.length - index }}
									// a card behind is a button: it comes to the front with its category's top article
									{...(isFront
										? {}
										: {
												role: 'button',
												tabIndex: 0,
												'aria-label': t(`journal.categories.${key}.name`),
												onClick: () => setPicked(key),
												onKeyDown: (event: React.KeyboardEvent) => {
													if (event.key === 'Enter' || event.key === ' ') setPicked(key);
												},
											})}
									initial={{ opacity: 0, x: reduceMotion ? place.x : 0, y: place.y + 40, rotate: 0 }}
									animate={{ opacity: 1, x: place.x, y: place.y, rotate: place.rotate }}
									// first time: one after another; after a click: all together
									transition={{ duration: picked ? 0.7 : 1.1, ease: EASE, delay: picked ? 0 : 0.3 + index * 0.12 }}
									whileHover={reduceMotion ? undefined : { y: place.y - 14 }}
								>
									<span className={'fan-cover'}>
										{isFront && featured ? (
											<ArticleCover article={featured} sizes={'420px'} />
										) : isFront ? (
											<Image src={peaks} alt={''} fill sizes={'420px'} placeholder={'blur'} />
										) : (
											<Icon className={'fan-icon'} />
										)}
										<span className={'fan-badge'}>{t(`journal.categories.${key}.short`)}</span>
										{isFront && featured && (
											<span className={'fan-popular'}>
												<LuFlame />
												{t('journal.popular')}
											</span>
										)}
									</span>
									{isFront && (
										<span className={'fan-body'}>
											<strong>{featured ? localize(featured.title, locale) : t('journal.emptyTitle')}</strong>
											<span className={'fan-foot'}>
												{featured ? (
													<span className={'fan-meta'}>
														<span>
															<LuEye />
															{compactNumber(featured.viewCount)}
														</span>
														<span>
															<LuHeart />
															{compactNumber(featured.likeCount)}
														</span>
														<span>
															<LuMessageSquare />
															{compactNumber(featured.commentCount)}
														</span>
													</span>
												) : (
													<small>{t('journal.comingSoon')}</small>
												)}
												{featured && (
													<Link
														href={`/journal/${featured.slug}`}
														className={'fan-link'}
														aria-label={t('journal.read')}
													>
														<LuArrowUpRight />
													</Link>
												)}
											</span>
										</span>
									)}
								</motion.div>
							);
						})}
					{/* phones: says the cards behind can be tapped */}
					<span className={'fan-hint'}>
						<LuPointer />
						{t('journal.fanHint')}
					</span>
				</Box>
			</Box>
		</Stack>
	);
};

export default JournalHero;
