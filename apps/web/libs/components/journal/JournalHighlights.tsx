import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { Box } from '@mui/material';
import { LuArrowRight, LuFeather, LuStar } from 'react-icons/lu';
import { Article } from '../../types/article/article';
import { localize } from '../../utils';
import ScrollRise from '../common/ScrollRise';
import RichText from '../common/RichText';
import { ArticleCover, ArticleMeta, CATEGORIES } from './shared';

interface JournalHighlightsProps {
	featured?: Article;
	latest: Article[];
	onViewAll: () => void;
}

/** The featured article and the latest ones; an honest note while nothing is published yet. */
const JournalHighlights = ({ featured, latest, onViewAll }: JournalHighlightsProps) => {
	const { t } = useTranslation('common');
	const { locale } = useRouter();

	if (!featured) {
		return (
			<Box component={'section'} className={'journal-highlights empty'}>
				<ScrollRise className={'journal-empty'} order={0}>
					<span className={'empty-icon'}>
						<LuFeather />
					</span>
					<strong>{t('journal.emptyTitle')}</strong>
					<RichText text={t('journal.emptyText')} />
					<span className={'empty-topics'}>
						{CATEGORIES.map((category) => {
							const Icon = category.icon;
							return (
								<span key={category.key}>
									<Icon />
									{t(`journal.categories.${category.key}.name`)}
								</span>
							);
						})}
					</span>
				</ScrollRise>
			</Box>
		);
	}

	return (
		<Box component={'section'} className={'journal-highlights'}>
			{/* featured */}
			<ScrollRise className={'journal-featured'} order={0}>
				<Link href={`/journal/${featured.slug}`} className={'featured-link'} data-cursor={'read'}>
					<span className={'featured-cover'}>
						<ArticleCover article={featured} sizes={'(max-width: 1024px) 100vw, 55vw'} />
					</span>
					<span className={'featured-body'}>
						<span className={'featured-badge'}>
							<LuStar />
							{t('journal.featured')}
						</span>
						<span className={'article-category'}>{t(`journal.categories.${featured.category}.name`)}</span>
						<strong className={'featured-title'}>{localize(featured.title, locale)}</strong>
						<span className={'featured-excerpt'}>{localize(featured.excerpt, locale)}</span>
						<span className={'featured-foot'}>
							<ArticleMeta article={featured} />
							<span className={'read-button'}>
								{t('journal.read')}
								<LuArrowRight />
							</span>
						</span>
					</span>
				</Link>
			</ScrollRise>

			{/* latest */}
			<ScrollRise className={'journal-latest'} order={1}>
				<span className={'latest-head'}>
					<h2>{t('journal.latest')}</h2>
					<button type={'button'} onClick={onViewAll}>
						{t('journal.viewAll')}
						<LuArrowRight />
					</button>
				</span>
				{latest.length === 0 && <RichText className={'latest-empty'} text={t('journal.latestEmpty')} />}
				<ul>
					{latest.map((article) => (
						<li key={article._id}>
							<Link href={`/journal/${article.slug}`} className={'latest-item'} data-cursor={'read'}>
								<span className={'latest-thumb'}>
									<ArticleCover article={article} sizes={'140px'} />
								</span>
								<span className={'latest-body'}>
									<span className={'article-category'}>{t(`journal.categories.${article.category}.name`)}</span>
									<strong>{localize(article.title, locale)}</strong>
									<ArticleMeta article={article} />
								</span>
							</Link>
						</li>
					))}
				</ul>
			</ScrollRise>
		</Box>
	);
};

export default JournalHighlights;
