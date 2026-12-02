import React, { useState } from 'react';
import { makeVar, useMutation, useReactiveVar } from '@apollo/client';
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
import { LIKE_ARTICLE } from '../../../apollo/user/mutation';
import LikeBurst from '../common/LikeBurst';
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

/** Articles this visitor liked in this visit, so every card of the same article agrees. */
export const likedArticles = makeVar<Record<string, boolean>>({});

interface LikeResult {
	likeArticle: { data: { articleId: string; liked: boolean; likeCount: number } };
}

/** The heart on a card: likes / unlikes right there, without opening the article. */
const LikeCount = ({ article }: { article: Article }) => {
	const { t } = useTranslation('common');
	const liked = useReactiveVar(likedArticles)[article._id] ?? false;
	// a new number plays the burst once
	const [burst, setBurst] = useState<number>(0);
	const [likeArticle, { loading }] = useMutation<LikeResult>(LIKE_ARTICLE, {
		// the new count goes into every card showing this article
		update: (cache, { data }) => {
			const result = data?.likeArticle.data;
			if (!result) return;
			cache.modify({
				id: cache.identify({ __typename: 'Article', _id: article._id }),
				fields: { likeCount: () => result.likeCount },
			});
			likedArticles({ ...likedArticles(), [article._id]: result.liked });
			if (result.liked) setBurst((value) => value + 1);
		},
	});

	/** HANDLERS **/
	const toggle = (event: React.MouseEvent | React.KeyboardEvent) => {
		// the card around it is a link: like here, don't open the article
		event.preventDefault();
		event.stopPropagation();
		if (!loading) void likeArticle({ variables: { articleId: article._id } }).catch(() => undefined);
	};

	return (
		<span
			role={'button'}
			tabIndex={0}
			className={`meta-action like ${liked ? 'on' : ''}`}
			title={t('journal.likes')}
			aria-pressed={liked}
			onClick={toggle}
			onKeyDown={(event) => {
				if (event.key === 'Enter' || event.key === ' ') toggle(event);
			}}
		>
			<span className={'heart'}>
				<LuHeart key={burst} />
				<LikeBurst play={burst} />
			</span>
			{compactNumber(article.likeCount)}
		</span>
	);
};

/** The comment count on a card: opens the article right at its comments. */
const CommentCount = ({ article }: { article: Article }) => {
	const { t } = useTranslation('common');
	const router = useRouter();
	const open = (event: React.MouseEvent | React.KeyboardEvent) => {
		event.preventDefault();
		event.stopPropagation();
		void router.push(`/journal/${article.slug}#comments`);
	};
	return (
		<span
			role={'link'}
			tabIndex={0}
			className={'meta-action'}
			title={t('journal.comments')}
			onClick={open}
			onKeyDown={(event) => {
				if (event.key === 'Enter') open(event);
			}}
		>
			<LuMessageSquare />
			{compactNumber(article.commentCount)}
		</span>
	);
};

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
			<LikeCount article={article} />
			{!short && <CommentCount article={article} />}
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
