import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { Box } from '@mui/material';
import { useMutation, useQuery } from '@apollo/client';
import { AnimatePresence, motion } from 'motion/react';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import {
	LuChevronLeft,
	LuChevronRight,
	LuExternalLink,
	LuEye,
	LuHeart,
	LuMessageSquare,
	LuPencil,
	LuPlus,
	LuSearch,
	LuStar,
	LuTrash2,
} from 'react-icons/lu';
import { GET_ALL_ARTICLES_BY_ADMIN } from '../../../../apollo/admin/query';
import { REMOVE_ARTICLE, UPDATE_ARTICLE } from '../../../../apollo/admin/mutation';
import { ArticleCategory } from '../../../enums/article.enum';
import { AdminArticles } from '../../../types/admin/dashboard';
import { compactNumber, formatDay, localize, mediaSrc } from '../../../utils';
import peaks from '../../../../public/img/experience-hero-bg.webp';

const EASE = [0.22, 1, 0.36, 1] as const;
const PAGE = 8;
const TABS: { key: string; status?: 'PUBLISHED' | 'DRAFT' }[] = [
	{ key: 'all' },
	{ key: 'published', status: 'PUBLISHED' },
	{ key: 'drafts', status: 'DRAFT' },
];

/** How many articles a status has (one tiny request per tab). */
const useCount = (status?: string) => {
	const { data } = useQuery<{ getAllArticlesByAdmin: AdminArticles }>(GET_ALL_ARTICLES_BY_ADMIN, {
		variables: { input: { limit: 1, ...(status ? { status } : {}) } },
		fetchPolicy: 'cache-and-network',
	});
	return data?.getAllArticlesByAdmin.metaCounter?.[0]?.total ?? 0;
};

/** Every article, drafts included: tabs, category, search, featured toggle, edit / view / delete. */
const AdminArticleList = () => {
	const { t } = useTranslation('common');
	const { locale } = useRouter();
	const reduceMotion = useReducedMotion();
	const [tab, setTab] = useState<string>('all');
	const [category, setCategory] = useState<string>('');
	const [typed, setTyped] = useState<string>('');
	const [search, setSearch] = useState<string>('');
	const [page, setPage] = useState<number>(1);

	/** LIFECYCLES **/
	useEffect(() => {
		const timer = setTimeout(() => {
			setPage(1);
			setSearch(typed.trim());
		}, 350);
		return () => clearTimeout(timer);
	}, [typed]);

	/** APOLLO REQUESTS **/
	const status = TABS.find((item) => item.key === tab)?.status;
	const { data, loading, refetch } = useQuery<{ getAllArticlesByAdmin: AdminArticles }>(GET_ALL_ARTICLES_BY_ADMIN, {
		variables: {
			input: {
				page,
				limit: PAGE,
				...(status ? { status } : {}),
				...(category ? { category } : {}),
				...(search.length >= 2 ? { search } : {}),
			},
		},
		fetchPolicy: 'cache-and-network',
	});
	const counts: Record<string, number> = {
		all: useCount(),
		published: useCount('PUBLISHED'),
		drafts: useCount('DRAFT'),
	};
	const [updateArticle] = useMutation(UPDATE_ARTICLE);
	const [removeArticle] = useMutation(REMOVE_ARTICLE, { refetchQueries: [GET_ALL_ARTICLES_BY_ADMIN] });

	const articles = data?.getAllArticlesByAdmin.list ?? [];
	const total = data?.getAllArticlesByAdmin.metaCounter?.[0]?.total ?? 0;
	const pages = Math.max(1, Math.ceil(total / PAGE));

	/** HANDLERS **/
	const toggleFeatured = async (id: string, featured: boolean) => {
		await updateArticle({ variables: { input: { _id: id, featured: !featured } } });
		void refetch();
	};
	const remove = async (id: string, title: string) => {
		if (!window.confirm(t('admin.journal.confirmDelete', { title }))) return;
		await removeArticle({ variables: { articleId: id } });
	};

	return (
		<Box className={'admin-journal'}>
			<motion.div
				className={'admin-page-head'}
				initial={{ opacity: 0, y: reduceMotion ? 0 : 20 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.7, ease: EASE }}
			>
				<span>
					<h1>{t('admin.menu.journal')}</h1>
					<p>{t('admin.journal.subtitle')}</p>
				</span>
				<Link href={'/admin/journal/new'} className={'admin-primary'}>
					<LuPlus />
					{t('admin.journal.new')}
				</Link>
			</motion.div>

			<motion.section
				className={'admin-card journal-table-card'}
				initial={{ opacity: 0, y: reduceMotion ? 0 : 24 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.7, ease: EASE, delay: 0.1 }}
			>
				<span className={'admin-toolbar'}>
					<span className={'admin-tabs'}>
						{TABS.map((item) => (
							<button
								key={item.key}
								type={'button'}
								className={tab === item.key ? 'active' : ''}
								onClick={() => {
									setTab(item.key);
									setPage(1);
								}}
							>
								{t(`admin.journal.tabs.${item.key}`)} ({counts[item.key]})
							</button>
						))}
					</span>
					<span className={'admin-filters'}>
						<select
							value={category}
							onChange={(event) => {
								setCategory(event.target.value);
								setPage(1);
							}}
							aria-label={t('admin.journal.category')}
						>
							<option value={''}>{t('admin.journal.allCategories')}</option>
							{Object.values(ArticleCategory).map((value) => (
								<option key={value} value={value}>
									{t(`journal.categories.${value}.name`)}
								</option>
							))}
						</select>
						<label className={'admin-search'}>
							<LuSearch />
							<input
								type={'search'}
								value={typed}
								onChange={(event) => setTyped(event.target.value)}
								placeholder={t('admin.journal.search')}
							/>
						</label>
					</span>
				</span>

				<div className={'journal-table'} role={'table'}>
					<span className={'table-head'} role={'row'}>
						<span>{t('admin.journal.col.article')}</span>
						<span>{t('admin.journal.col.category')}</span>
						<span>{t('admin.journal.col.status')}</span>
						<span>{t('admin.journal.col.featured')}</span>
						<span>{t('admin.journal.col.stats')}</span>
						<span>{t('admin.journal.col.date')}</span>
						<span />
					</span>
					<AnimatePresence initial={false}>
						{articles.map((article, index) => {
							const title = localize(article.title, locale);
							return (
								<motion.span
									key={article._id}
									className={'table-row'}
									role={'row'}
									layout={!reduceMotion}
									initial={{ opacity: 0, y: reduceMotion ? 0 : 12 }}
									animate={{ opacity: 1, y: 0 }}
									exit={{ opacity: 0, x: reduceMotion ? 0 : -30 }}
									transition={{ duration: 0.4, ease: EASE, delay: index * 0.04 }}
								>
									<Link href={`/admin/journal/${article._id}`} className={'row-article'}>
										<span className={'row-thumb'}>
											{article.cover?.url ? (
												<Image src={mediaSrc(article.cover.url)} alt={''} fill sizes={'64px'} unoptimized />
											) : (
												<Image src={peaks} alt={''} fill sizes={'64px'} />
											)}
										</span>
										<strong>{title}</strong>
									</Link>
									<span className={'row-pill'}>{t(`journal.categories.${article.category}.short`)}</span>
									<span className={`row-status ${article.status.toLowerCase()}`}>
										{t(`admin.journal.status.${article.status}`)}
									</span>
									<button
										type={'button'}
										className={`row-star ${article.featured ? 'on' : ''}`}
										onClick={() => toggleFeatured(article._id, article.featured)}
										aria-pressed={article.featured}
										aria-label={t('admin.journal.col.featured')}
									>
										<LuStar />
									</button>
									<span className={'row-stats'}>
										<span>
											<LuEye />
											{compactNumber(article.viewCount)}
										</span>
										<span>
											<LuHeart />
											{compactNumber(article.likeCount)}
										</span>
										<span>
											<LuMessageSquare />
											{compactNumber(article.commentCount)}
										</span>
									</span>
									<span className={'row-date'}>{formatDay(article.publishedAt ?? article.updatedAt, locale)}</span>
									<span className={'row-actions'}>
										<Link
											href={`/admin/journal/${article._id}`}
											aria-label={t('admin.journal.edit')}
											title={t('admin.journal.edit')}
										>
											<LuPencil />
										</Link>
										{article.status === 'PUBLISHED' && (
											<a
												href={`/journal/${article.slug}`}
												target={'_blank'}
												rel={'noreferrer'}
												aria-label={t('admin.journal.view')}
												title={t('admin.journal.view')}
											>
												<LuExternalLink />
											</a>
										)}
										<button
											type={'button'}
											className={'danger'}
											onClick={() => remove(article._id, title)}
											aria-label={t('admin.journal.delete')}
											title={t('admin.journal.delete')}
										>
											<LuTrash2 />
										</button>
									</span>
								</motion.span>
							);
						})}
					</AnimatePresence>
					{!loading && articles.length === 0 && <p className={'admin-empty'}>{t('admin.journal.empty')}</p>}
				</div>

				<span className={'admin-pager'}>
					<small>{t('admin.journal.showing', { count: articles.length, total })}</small>
					<span>
						<button type={'button'} disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label={'previous'}>
							<LuChevronLeft />
						</button>
						<b>
							{page} / {pages}
						</b>
						<button type={'button'} disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label={'next'}>
							<LuChevronRight />
						</button>
					</span>
				</span>
			</motion.section>
		</Box>
	);
};

export default AdminArticleList;
