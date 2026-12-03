import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { Box } from '@mui/material';
import { useQuery } from '@apollo/client';
import { motion } from 'motion/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { LuArrowDown, LuArrowUpDown, LuArrowUpRight, LuLayoutGrid, LuLoaderCircle, LuSearch } from 'react-icons/lu';
import { GET_ARTICLES } from '../../../apollo/user/query';
import { ArticleCategory, ArticleSort } from '../../enums/article.enum';
import { Article, Articles, JournalStats } from '../../types/article/article';
import { localize } from '../../utils';
import ScrollRise from '../common/ScrollRise';
import ScrollRevealText from '../common/ScrollRevealText';
import { ArticleCover, ArticleMeta, CATEGORIES } from './shared';
import peaks from '../../../public/img/experience-hero-bg.webp';

const EASE = [0.22, 1, 0.36, 1] as const;
const PAGE = 7;

type CardShape = 'big' | 'tall' | 'wide';
/**
 * Every 7 articles fill one bento block of three columns:
 * left = big + wide, middle = tall + tall, right = tall + wide + wide.
 */
const BLOCK: { column: number; shape: CardShape }[] = [
	{ column: 0, shape: 'big' },
	{ column: 1, shape: 'tall' },
	{ column: 2, shape: 'tall' },
	{ column: 0, shape: 'wide' },
	{ column: 1, shape: 'tall' },
	{ column: 2, shape: 'wide' },
	{ column: 2, shape: 'wide' },
];

interface JournalArticlesProps {
	stats?: JournalStats;
	category: ArticleCategory | null;
	onCategory: (category: ArticleCategory | null) => void;
}

/** One article card in the bento grid. */
const ArticleCard = ({ article, shape, index }: { article: Article; shape: CardShape; index: number }) => {
	const { t } = useTranslation('common');
	const { locale } = useRouter();
	const reduceMotion = useReducedMotion();
	return (
		<motion.article
			className={`journal-card ${shape}`}
			// on a phone the columns dissolve and the cards follow this order (newest first)
			style={{ order: index }}
			initial={{ opacity: 0, y: reduceMotion ? 0 : 40 }}
			whileInView={{ opacity: 1, y: 0 }}
			viewport={{ once: true, amount: 0.25 }}
			transition={{ duration: 0.8, ease: EASE, delay: (index % PAGE) * 0.06 }}
		>
			<Link href={`/journal/${article.slug}`}>
				<span className={'card-cover'}>
					<ArticleCover
						article={article}
						sizes={shape === 'big' ? '(max-width: 1024px) 90vw, 38vw' : '(max-width: 1024px) 90vw, 26vw'}
					/>
					<span className={'card-badge'}>{t(`journal.categories.${article.category}.name`)}</span>
				</span>
				<span className={'card-body'}>
					<strong>{localize(article.title, locale)}</strong>
					{shape === 'big' && <span className={'card-excerpt'}>{localize(article.excerpt, locale)}</span>}
					<span className={'card-foot'}>
						<ArticleMeta article={article} stacked={shape !== 'big'} />
						<span className={'card-arrow'}>
							<LuArrowUpRight />
						</span>
					</span>
				</span>
			</Link>
		</motion.article>
	);
};

/** Every published article: category tabs, search, sort, a bento grid and "load more". */
const JournalArticles = ({ stats, category, onCategory }: JournalArticlesProps) => {
	const { t } = useTranslation('common');
	const [sort, setSort] = useState<ArticleSort>(ArticleSort.LATEST);
	const [limit, setLimit] = useState<number>(PAGE);
	const [typed, setTyped] = useState<string>('');
	const [search, setSearch] = useState<string>('');

	/** LIFECYCLES **/
	useEffect(() => {
		// search after a short pause in typing, not on every key
		const timer = setTimeout(() => {
			setLimit(PAGE);
			setSearch(typed.trim());
		}, 350);
		return () => clearTimeout(timer);
	}, [typed]);

	/** APOLLO REQUESTS **/
	const { data, previousData, loading } = useQuery<{ getArticles: Articles }>(GET_ARTICLES, {
		variables: {
			input: { limit, sort, ...(category ? { category } : {}), ...(search.length >= 2 ? { search } : {}) },
		},
		fetchPolicy: 'cache-and-network',
	});
	// keep the old cards while the next page loads, so the grid doesn't jump
	const result = (data ?? previousData)?.getArticles;
	const articles = result?.list ?? [];
	const total = result?.metaCounter?.[0]?.total ?? 0;
	const counts = new Map(stats?.categories.map((item) => [item.category, item.count]));

	/** HANDLERS **/
	const choose = (next: ArticleCategory | null) => {
		setLimit(PAGE);
		onCategory(next);
	};

	// nothing published anywhere yet: the note above already says so
	if (!stats?.totalArticles) return null;

	// split into blocks of 7, each block into its three columns
	const blocks: { article: Article; shape: CardShape; index: number }[][][] = [];
	articles.forEach((article, index) => {
		const block = Math.floor(index / PAGE);
		const place = BLOCK[index % PAGE];
		blocks[block] ??= [[], [], []];
		blocks[block][place.column].push({ article, shape: place.shape, index });
	});

	return (
		<Box component={'section'} id={'all-articles'} className={'journal-all'}>
			<Box className={'journal-all-bg'} aria-hidden={'true'}>
				<Image src={peaks} alt={''} fill sizes={'50vw'} placeholder={'blur'} />
			</Box>

			<ScrollRise className={'all-head'} order={0}>
				<span className={'all-intro'}>
					<span className={'eyebrow'}>
						<span>{t('journal.eyebrow')}</span>
						<span className={'line'} />
					</span>
					<h2>
						{t('journal.allTitle1')} <span className={'accent'}>{t('journal.allTitle2')}</span>
						<span className={'dot'}>.</span>
					</h2>
				</span>
				<span className={'all-text'}>
					<ScrollRevealText className={'text'} text={t('journal.allText')} dim={0.3} />
				</span>
			</ScrollRise>

			<ScrollRise className={'journal-toolbar'} order={0}>
				<span className={'journal-tabs'}>
					<button type={'button'} className={category === null ? 'active' : ''} onClick={() => choose(null)}>
						<LuLayoutGrid />
						{t('journal.all')} ({stats.totalArticles})
					</button>
					{CATEGORIES.map((item) => {
						const Icon = item.icon;
						return (
							<button
								key={item.key}
								type={'button'}
								className={category === item.key ? 'active' : ''}
								onClick={() => choose(item.key)}
							>
								<Icon />
								{t(`journal.categories.${item.key}.short`)} ({counts.get(item.key) ?? 0})
							</button>
						);
					})}
				</span>
				<span className={'journal-tools'}>
					<label className={'journal-search'}>
						<LuSearch />
						<input
							type={'search'}
							value={typed}
							onChange={(event) => setTyped(event.target.value)}
							placeholder={t('journal.search')}
							maxLength={100}
						/>
					</label>
					<label className={'journal-sort'}>
						<LuArrowUpDown />
						<select
							value={sort}
							onChange={(event) => {
								setLimit(PAGE);
								setSort(event.target.value as ArticleSort);
							}}
							aria-label={t('journal.sortLabel')}
						>
							{Object.values(ArticleSort).map((value) => (
								<option key={value} value={value}>
									{t(`journal.sort.${value}`)}
								</option>
							))}
						</select>
					</label>
				</span>
			</ScrollRise>

			{blocks.map((columns, blockIndex) => (
				<Box key={blockIndex} className={'journal-bento'}>
					{columns.map((cards, columnIndex) => (
						<Box key={columnIndex} className={'bento-column'}>
							{cards.map((card) => (
								<ArticleCard key={card.article._id} {...card} />
							))}
						</Box>
					))}
				</Box>
			))}

			{!loading && articles.length === 0 && (
				<p className={'journal-none'}>{t(search ? 'journal.noneFound' : 'journal.noneInCategory')}</p>
			)}

			{articles.length < total && (
				<button
					type={'button'}
					className={'journal-more'}
					onClick={() => setLimit((value) => Math.min(value + PAGE, 49))}
					disabled={loading}
				>
					{t('journal.more')}
					{loading ? <LuLoaderCircle className={'spin'} /> : <LuArrowDown />}
				</button>
			)}
		</Box>
	);
};

export default JournalArticles;
