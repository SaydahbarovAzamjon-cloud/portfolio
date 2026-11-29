import React from 'react';
import Image from 'next/image';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { IconType } from 'react-icons';
import {
	LuBookOpen,
	LuBriefcaseBusiness,
	LuCalendar,
	LuClock,
	LuCodeXml,
	LuEye,
	LuHeart,
	LuMessageSquare,
	LuSparkles,
} from 'react-icons/lu';
import { ArticleCategory } from '../../enums/article.enum';
import { Article } from '../../types/article/article';
import { compactNumber, formatDay, localize, mediaSrc } from '../../utils';
import peaks from '../../../public/img/experience-hero-bg.webp';

/** Building blocks shared by the journal sections. */

/** Each category's icon (names and topics in journal.categories.<key>). */
export const CATEGORIES: { key: ArticleCategory; icon: IconType }[] = [
	{ key: ArticleCategory.DEVELOPMENT, icon: LuCodeXml },
	{ key: ArticleCategory.AI_ML, icon: LuSparkles },
	{ key: ArticleCategory.PERSONAL, icon: LuBookOpen },
	{ key: ArticleCategory.FREELANCE, icon: LuBriefcaseBusiness },
];

/** Date, reading time and the counters under an article title. */
export const ArticleMeta = ({
	article,
	short = false,
	stacked = false,
}: {
	article: Article;
	short?: boolean;
	/** date + reading time on one line, the counters on the next */
	stacked?: boolean;
}) => {
	const { t } = useTranslation('common');
	const { locale } = useRouter();
	const minutes = (locale === 'ko' && article.readingTime?.ko) || article.readingTime?.en || 1;
	return (
		<span className={'article-meta'}>
			{article.publishedAt && (
				<span>
					<LuCalendar />
					{formatDay(article.publishedAt, locale)}
				</span>
			)}
			<span>
				<LuClock />
				{t('journal.minRead', { count: minutes })}
			</span>
			{stacked && <span className={'meta-break'} />}
			<span title={t('journal.views')}>
				<LuEye />
				{compactNumber(article.viewCount)}
			</span>
			<span title={t('journal.likes')}>
				<LuHeart />
				{compactNumber(article.likeCount)}
			</span>
			{!short && (
				<span title={t('journal.comments')}>
					<LuMessageSquare />
					{compactNumber(article.commentCount)}
				</span>
			)}
		</span>
	);
};

/** The article's cover, or the site's peaks while it has none. */
export const ArticleCover = ({ article, sizes }: { article: Article; sizes: string }) => {
	const { locale } = useRouter();
	if (!article.cover?.url) return <Image src={peaks} alt={''} fill sizes={sizes} placeholder={'blur'} />;
	return (
		<Image
			src={mediaSrc(article.cover.url)}
			alt={localize(article.cover.alt, locale)}
			fill
			sizes={sizes}
			// covers come from the API's upload folder, whose host differs per deployment
			unoptimized
		/>
	);
};
