import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { Box } from '@mui/material';
import { useQuery } from '@apollo/client';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { LuArrowRight, LuLoaderCircle } from 'react-icons/lu';
import { GET_ARTICLES } from '../../../apollo/user/query';
import { ArticleCategory, ArticleSort } from '../../enums/article.enum';
import { Articles, JournalStats } from '../../types/article/article';
import { localize } from '../../utils';
import ScrollRise from '../common/ScrollRise';
import { ArticleCover, ArticleMeta, CATEGORIES } from './shared';

const EASE = [0.22, 1, 0.36, 1] as const;
const PAGE = 6;

interface JournalArticlesProps {
	stats?: JournalStats;
	category: ArticleCategory | null;
	onCategory: (category: ArticleCategory | null) => void;
}

/** Every published article: category tabs, sort and "load more". */
const JournalArticles = ({ stats, category, onCategory }: JournalArticlesProps) => {
	const { t } = useTranslation('common');
	const { locale } = useRouter();
	const reduceMotion = useReducedMotion();
	const [sort, setSort] = useState<ArticleSort>(ArticleSort.LATEST);
	const [limit, setLimit] = useState<number>(PAGE);

	/** APOLLO REQUESTS **/
	const { data, loading } = useQuery<{ getArticles: Articles }>(GET_ARTICLES, {
		variables: { input: { limit, sort, ...(category ? { category } : {}) } },
		fetchPolicy: 'cache-and-network',
	});
	const articles = data?.getArticles.list ?? [];
	const total = data?.getArticles.metaCounter?.[0]?.total ?? 0;
	const counts = new Map(stats?.categories.map((item) => [item.category, item.count]));

	/** HANDLERS **/
	const choose = (next: ArticleCategory | null) => {
		setLimit(PAGE);
		onCategory(next);
	};

	// nothing published anywhere yet: the note above already says so
	if (!stats?.totalArticles) return null;

	return (
		<Box component={'section'} id={'all-articles'} className={'journal-all'}>
			<ScrollRise className={'journal-toolbar'} order={0}>
				<span className={'journal-tabs'}>
					<button type={'button'} className={category === null ? 'active' : ''} onClick={() => choose(null)}>
						{t('journal.all')}
						<small>{stats.totalArticles}</small>
					</button>
					{CATEGORIES.map((item) => (
						<button
							key={item.key}
							type={'button'}
							className={category === item.key ? 'active' : ''}
							onClick={() => choose(item.key)}
						>
							{t(`journal.categories.${item.key}.name`)}
							<small>{counts.get(item.key) ?? 0}</small>
						</button>
					))}
				</span>
				<select
					className={'journal-sort'}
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
			</ScrollRise>

			<Box className={'journal-grid'}>
				<AnimatePresence mode={'popLayout'}>
					{articles.map((article, index) => (
						<motion.article
							key={article._id}
							layout={!reduceMotion}
							className={'journal-card'}
							initial={{ opacity: 0, y: reduceMotion ? 0 : 30 }}
							animate={{ opacity: 1, y: 0 }}
							exit={{ opacity: 0, scale: 0.96 }}
							transition={{ duration: 0.6, ease: EASE, delay: (index % PAGE) * 0.06 }}
						>
							<Link href={`/journal/${article.slug}`}>
								<span className={'card-cover'}>
									<ArticleCover article={article} sizes={'(max-width: 1024px) 90vw, 30vw'} />
									<span className={'article-category'}>{t(`journal.categories.${article.category}.name`)}</span>
								</span>
								<span className={'card-body'}>
									<strong>{localize(article.title, locale)}</strong>
									<span className={'card-excerpt'}>{localize(article.excerpt, locale)}</span>
									<ArticleMeta article={article} short />
								</span>
							</Link>
						</motion.article>
					))}
				</AnimatePresence>
			</Box>

			{!loading && articles.length === 0 && <p className={'journal-none'}>{t('journal.noneInCategory')}</p>}

			{articles.length < total && (
				<button
					type={'button'}
					className={'journal-more'}
					onClick={() => setLimit((value) => Math.min(value + PAGE, 50))}
					disabled={loading}
				>
					{loading ? <LuLoaderCircle className={'spin'} /> : null}
					{t('journal.more')}
					<LuArrowRight />
				</button>
			)}
		</Box>
	);
};

export default JournalArticles;
