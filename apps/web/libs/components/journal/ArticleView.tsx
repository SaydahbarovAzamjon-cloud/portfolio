import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { Box, Stack } from '@mui/material';
import { useMutation, useQuery } from '@apollo/client';
import { motion } from 'motion/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import Markdown, { Components } from 'react-markdown';
import { IconType } from 'react-icons';
import {
	LuArrowLeft,
	LuBadgeCheck,
	LuCalendar,
	LuCheck,
	LuClock,
	LuCopy,
	LuEye,
	LuFileQuestion,
	LuHeart,
	LuMail,
	LuMessageSquare,
	LuReply,
	LuSend,
	LuShare2,
} from 'react-icons/lu';
import { SiGithub, SiInstagram, SiTelegram, SiX } from 'react-icons/si';
import { FaLinkedinIn } from 'react-icons/fa6';
import { GET_ARTICLE, GET_ARTICLES, GET_COMMENTS, GET_PROFILE } from '../../../apollo/user/query';
import { CREATE_COMMENT, LIKE_ARTICLE, SHARE_ARTICLE } from '../../../apollo/user/mutation';
import { SocialPlatform } from '../../enums/profile.enum';
import { FALLBACK_CONTACT, withFallbackSocials } from '../../fallback';
import { ArticleComment, ArticleDetail, Articles } from '../../types/article/article';
import { Profile } from '../../types/profile/profile';
import { compactNumber, formatDay, localize } from '../../utils';
import { ArticleCover } from './shared';
import LikeBurst from '../common/LikeBurst';
import portrait from '../../../public/img/home/about-portrait.webp';

const EASE = [0.22, 1, 0.36, 1] as const;
const SOCIAL_ICONS: Partial<Record<SocialPlatform, IconType>> = {
	[SocialPlatform.GITHUB]: SiGithub,
	[SocialPlatform.LINKEDIN]: FaLinkedinIn,
	[SocialPlatform.INSTAGRAM]: SiInstagram,
	[SocialPlatform.TELEGRAM]: SiTelegram,
	[SocialPlatform.X]: SiX,
};

/** "The Problem" → "the-problem": the id a table-of-contents link jumps to. */
const headingId = (text: string): string =>
	text
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]+/gu, '-')
		.replace(/^-|-$/g, '');

/** Text of a markdown heading node (it can contain bold / code parts). */
const nodeText = (children: React.ReactNode): string =>
	React.Children.toArray(children)
		.map((child) =>
			typeof child === 'string'
				? child
				: React.isValidElement(child)
					? nodeText((child.props as { children?: React.ReactNode }).children)
					: '',
		)
		.join('');

/** A code block with window dots and a copy button. */
const CodeBlock = ({ children }: { children?: React.ReactNode }) => {
	const [copied, setCopied] = useState<boolean>(false);
	const copy = async () => {
		try {
			await navigator.clipboard.writeText(nodeText(children));
			setCopied(true);
			setTimeout(() => setCopied(false), 1600);
		} catch {
			// clipboard blocked: nothing to do
		}
	};
	return (
		<span className={'code-window'}>
			<span className={'code-bar'}>
				<i />
				<i />
				<i />
				<button type={'button'} onClick={copy} aria-label={'copy'}>
					{copied ? <LuCheck /> : <LuCopy />}
				</button>
			</span>
			<pre>{children}</pre>
		</span>
	);
};

const MARKDOWN: Components = {
	h2: ({ children }) => <h2 id={headingId(nodeText(children))}>{children}</h2>,
	pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
	a: ({ href, children }) => (
		<a href={href} target={'_blank'} rel={'noreferrer'}>
			{children}
		</a>
	),
};

interface CommentItemProps {
	comment: ArticleComment;
	onReply?: (comment: ArticleComment) => void;
}

/** One comment with the replies under it. */
const CommentItem = ({ comment, onReply }: CommentItemProps) => {
	const { t } = useTranslation('common');
	const { locale } = useRouter();
	return (
		<li className={`comment ${comment.isOwnerReply ? 'owner' : ''}`}>
			{comment.isOwnerReply ? (
				<span className={'comment-avatar photo'}>
					<Image src={portrait} alt={''} fill sizes={'44px'} />
				</span>
			) : (
				<span className={'comment-avatar'}>{comment.authorName.charAt(0).toUpperCase()}</span>
			)}
			<span className={'comment-body'}>
				<span className={'comment-head'}>
					<strong>{comment.authorName}</strong>
					{comment.isOwnerReply && (
						<span className={'owner-badge'}>
							<LuBadgeCheck />
							{t('journal.article.author')}
						</span>
					)}
					<small>{formatDay(comment.createdAt, locale)}</small>
				</span>
				<p>{comment.content}</p>
				{onReply && (
					<button type={'button'} className={'comment-reply'} onClick={() => onReply(comment)}>
						<LuReply />
						{t('journal.article.reply')}
					</button>
				)}
				{!!comment.replies?.length && (
					<ul className={'comment-replies'}>
						{comment.replies.map((reply) => (
							<CommentItem key={reply._id} comment={reply} />
						))}
					</ul>
				)}
			</span>
		</li>
	);
};

/** The article page: header, body with a sidebar (author, contents, related), and comments. */
const ArticleView = ({ slug }: { slug: string }) => {
	const { t } = useTranslation('common');
	const { locale } = useRouter();
	const reduceMotion = useReducedMotion();
	const [copied, setCopied] = useState<boolean>(false);
	const [active, setActive] = useState<string>('');
	const [sortNewest, setSortNewest] = useState<boolean>(true);
	const [replyTo, setReplyTo] = useState<ArticleComment | null>(null);
	const [form, setForm] = useState({ authorName: '', authorEmail: '', content: '' });
	const [sent, setSent] = useState<boolean>(false);
	const [formError, setFormError] = useState<string>('');

	/** APOLLO REQUESTS **/
	// network-only: opening the page is what counts the view
	const { data, loading, error } = useQuery<{ getArticle: ArticleDetail }>(GET_ARTICLE, {
		variables: { slug },
		fetchPolicy: 'network-only',
	});
	const article = data?.getArticle;
	const { data: profileData } = useQuery<{ getProfile: Profile }>(GET_PROFILE, { fetchPolicy: 'cache-first' });
	const { data: commentsData, refetch: refetchComments } = useQuery<{ getComments: ArticleComment[] }>(GET_COMMENTS, {
		variables: { articleId: article?._id },
		skip: !article,
		fetchPolicy: 'cache-and-network',
	});
	const { data: relatedData } = useQuery<{ getArticles: Articles }>(GET_ARTICLES, {
		variables: { input: { limit: 4 } },
		skip: !article,
		fetchPolicy: 'cache-and-network',
	});
	const [burst, setBurst] = useState<number>(0);
	const [likeArticle, { data: likeData, loading: liking }] = useMutation(LIKE_ARTICLE, {
		// celebrate a new like (not an unlike)
		onCompleted: (result: { likeArticle?: { data?: { liked?: boolean } } }) => {
			if (result.likeArticle?.data?.liked) setBurst((value) => value + 1);
		},
	});
	const [shareArticle] = useMutation(SHARE_ARTICLE);
	const [createComment, { loading: sending }] = useMutation(CREATE_COMMENT);

	const body = article ? localize(article.content, locale) : '';
	// the table of contents: every "## heading" in the body
	const headings = useMemo(
		() =>
			body
				.split('\n')
				.filter((line) => line.startsWith('## '))
				.map((line) => {
					const text = line.slice(3).replace(/[*_`]/g, '').trim();
					return { id: headingId(text), text };
				}),
		[body],
	);

	/** LIFECYCLES **/
	useEffect(() => {
		if (!headings.length) return;
		// the heading nearest the top of the screen is the active one
		const observer = new IntersectionObserver(
			(entries) => {
				const visible = entries.filter((entry) => entry.isIntersecting);
				if (visible.length) setActive(visible[0].target.id);
			},
			{ rootMargin: '-120px 0px -65% 0px' },
		);
		headings.forEach((heading) => {
			const element = document.getElementById(heading.id);
			if (element) observer.observe(element);
		});
		return () => observer.disconnect();
	}, [headings]);

	useEffect(() => {
		// "/journal/slug#comments": the comments render after the article loads, so scroll once it is there
		if (!article || window.location.hash !== '#comments') return;
		const timer = setTimeout(
			() => document.getElementById('comments')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
			300,
		);
		return () => clearTimeout(timer);
	}, [article]);

	if (loading && !article) return <Stack className={'article-page loading'} />;
	if (error || !article) {
		return (
			<Stack className={'article-page'}>
				<Box className={'article-missing'}>
					<LuFileQuestion />
					<strong>{t('journal.article.missingTitle')}</strong>
					<p>{t('journal.article.missingText')}</p>
					<Link href={'/journal'} className={'article-back'}>
						<LuArrowLeft />
						{t('journal.article.back')}
					</Link>
				</Box>
			</Stack>
		);
	}

	const profile = profileData?.getProfile;
	const like = likeData?.likeArticle.data;
	const liked = like ? like.liked : !!article.meLiked;
	const likeCount = like ? like.likeCount : article.likeCount;
	const comments = [...(commentsData?.getComments ?? [])].sort(
		(a, b) => (sortNewest ? -1 : 1) * (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
	);
	const related = (relatedData?.getArticles.list ?? []).filter((item) => item._id !== article._id).slice(0, 3);
	const minutes = (locale === 'ko' && article.readingTime?.ko) || article.readingTime?.en || 1;
	const socials = withFallbackSocials(profile?.socials).filter((social) => SOCIAL_ICONS[social.platform]);

	/** HANDLERS **/
	const share = async () => {
		const url = window.location.href;
		try {
			if (navigator.share) await navigator.share({ title: localize(article.title, locale), url });
			else {
				await navigator.clipboard.writeText(url);
				setCopied(true);
				setTimeout(() => setCopied(false), 2000);
			}
			void shareArticle({ variables: { articleId: article._id } });
		} catch {
			// the visitor closed the share sheet: nothing to count
		}
	};

	const reply = (comment: ArticleComment) => {
		setReplyTo(comment);
		setSent(false);
		document.getElementById('comment-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
	};

	const submit = async (event: React.FormEvent) => {
		event.preventDefault();
		setFormError('');
		try {
			await createComment({
				variables: {
					input: {
						articleId: article._id,
						authorName: form.authorName.trim(),
						content: form.content.trim(),
						...(form.authorEmail.trim() ? { authorEmail: form.authorEmail.trim() } : {}),
						...(replyTo ? { parentId: replyTo._id } : {}),
					},
				},
			});
			setSent(true);
			setReplyTo(null);
			setForm({ authorName: '', authorEmail: '', content: '' });
			// the new comment is public right away: show it in the list
			void refetchComments();
			setTimeout(() => setSent(false), 2500);
		} catch {
			setFormError(t('journal.article.commentError'));
		}
	};

	const rise = (delay: number) => ({
		initial: { opacity: 0, y: reduceMotion ? 0 : 24 },
		animate: { opacity: 1, y: 0 },
		transition: { duration: 0.8, ease: EASE, delay },
	});

	return (
		<Stack className={'article-page'}>
			{/* header: text on the left, the cover fading in from the right */}
			<Box component={'section'} className={'article-hero'}>
				<motion.span
					className={'article-cover'}
					aria-hidden={'true'}
					initial={{ opacity: 0, scale: reduceMotion ? 1 : 1.05 }}
					animate={{ opacity: 1, scale: 1 }}
					transition={{ duration: 1.4, ease: EASE }}
				>
					<ArticleCover article={article} sizes={'70vw'} />
				</motion.span>

				<Box className={'article-head'}>
					<motion.div {...rise(0)}>
						<Link href={'/journal'} className={'article-back'}>
							<LuArrowLeft />
							{t('journal.article.back')}
						</Link>
					</motion.div>
					<motion.div className={'article-pills'} {...rise(0.08)}>
						<span className={'pill accent'}>{t(`journal.categories.${article.category}.name`)}</span>
						{article.tags.slice(0, 4).map((tag) => (
							<span key={tag} className={'pill'}>
								{tag}
							</span>
						))}
					</motion.div>
					<motion.h1 {...rise(0.16)}>{localize(article.title, locale)}</motion.h1>
					<motion.p className={'article-lead'} {...rise(0.24)}>
						{localize(article.excerpt, locale)}
					</motion.p>
					<motion.div className={'article-byline'} {...rise(0.32)}>
						<span className={'byline-author'}>
							<span className={'byline-photo'}>
								<Image src={portrait} alt={''} fill sizes={'48px'} />
							</span>
							<span>
								<strong>{profile?.name ?? 'Azamjon'}</strong>
								<small>{t('journal.article.role')}</small>
							</span>
						</span>
						<span className={'byline-stats'}>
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
							<span>
								<LuEye />
								{t('journal.article.views', { count: article.viewCount, value: compactNumber(article.viewCount) })}
							</span>
							<span>
								<LuHeart />
								{compactNumber(likeCount)}
							</span>
							<span>
								<LuMessageSquare />
								{compactNumber(article.commentCount)}
							</span>
						</span>
						<span className={'byline-actions'}>
							<button
								type={'button'}
								className={`icon-button ${liked ? 'on' : ''}`}
								onClick={() => likeArticle({ variables: { articleId: article._id } })}
								disabled={liking}
								aria-pressed={liked}
								aria-label={t('journal.likes')}
							>
								<LuHeart key={burst} />
								<LikeBurst play={burst} />
							</button>
							<button type={'button'} className={'icon-button'} onClick={share} aria-label={t('journal.article.share')}>
								{copied ? <LuCheck /> : <LuShare2 />}
							</button>
						</span>
					</motion.div>
				</Box>
			</Box>

			{/* body + sidebar */}
			<Box className={'article-main'}>
				<Box className={'article-column'}>
					<article className={'article-content'}>
						<Markdown components={MARKDOWN}>{body}</Markdown>
					</article>

					{/* comments */}
					<Box component={'section'} id={'comments'} className={'article-comments'}>
						<span className={'comments-head'}>
							<h2>{t('journal.article.commentsTitle', { count: comments.length })}</h2>
							{comments.length > 1 && (
								<label className={'comments-sort'}>
									{t('journal.article.sortBy')}
									<select
										value={sortNewest ? 'new' : 'old'}
										onChange={(event) => setSortNewest(event.target.value === 'new')}
									>
										<option value={'new'}>{t('journal.article.newest')}</option>
										<option value={'old'}>{t('journal.article.oldest')}</option>
									</select>
								</label>
							)}
						</span>

						{sent ? (
							<p className={'comment-sent'}>
								<LuCheck />
								{t('journal.article.commentSent')}
							</p>
						) : (
							<form id={'comment-form'} className={'comment-form'} onSubmit={submit}>
								<span className={'comment-avatar'}>
									<LuMessageSquare />
								</span>
								<span className={'form-box'}>
									{replyTo && (
										<span className={'replying'}>
											<LuReply />
											{t('journal.article.replyingTo', { name: replyTo.authorName })}
											<button type={'button'} onClick={() => setReplyTo(null)}>
												{t('journal.article.cancel')}
											</button>
										</span>
									)}
									<textarea
										required
										maxLength={2000}
										rows={3}
										value={form.content}
										onChange={(event) => setForm({ ...form, content: event.target.value })}
										placeholder={t('journal.article.comment')}
									/>
									<span className={'form-row'}>
										<input
											required
											maxLength={80}
											value={form.authorName}
											onChange={(event) => setForm({ ...form, authorName: event.target.value })}
											placeholder={t('journal.article.name')}
										/>
										<input
											type={'email'}
											maxLength={120}
											value={form.authorEmail}
											onChange={(event) => setForm({ ...form, authorEmail: event.target.value })}
											placeholder={t('journal.article.email')}
										/>
									</span>
									<span className={'form-foot'}>
										<small>{t('journal.article.formNote')}</small>
										<button type={'submit'} disabled={sending}>
											<LuSend />
											{t('journal.article.send')}
										</button>
									</span>
									{formError && <p className={'form-error'}>{formError}</p>}
								</span>
							</form>
						)}

						{comments.length === 0 && <p className={'comments-empty'}>{t('journal.article.commentsEmpty')}</p>}
						<ul className={'comment-list'}>
							{comments.map((comment) => (
								<CommentItem key={comment._id} comment={comment} onReply={reply} />
							))}
						</ul>
					</Box>
				</Box>

				<aside className={'article-side'}>
					{/* about the author */}
					<Box className={'side-card author-card'}>
						<h3>{t('journal.article.aboutAuthor')}</h3>
						<span className={'author-row'}>
							<span className={'author-photo'}>
								<Image src={portrait} alt={profile?.name ?? 'Azamjon'} fill sizes={'84px'} />
							</span>
							<span>
								<strong>{profile?.name ?? 'Azamjon'}</strong>
								<small>{t('journal.article.roleLong')}</small>
							</span>
						</span>
						<p>{t('journal.article.authorBio')}</p>
						<span className={'author-socials'}>
							{socials.map((social) => {
								const Icon = SOCIAL_ICONS[social.platform] ?? SiGithub;
								return (
									<a
										key={social.url}
										href={social.url}
										target={'_blank'}
										rel={'noreferrer'}
										aria-label={social.platform}
									>
										<Icon />
									</a>
								);
							})}
							<a href={`mailto:${profile?.contactEmail || FALLBACK_CONTACT.email}`} aria-label={'email'}>
								<LuMail />
							</a>
						</span>
					</Box>

					{/* table of contents */}
					{headings.length > 0 && (
						<Box className={'side-card toc-card'}>
							<h3>{t('journal.article.contents')}</h3>
							<ul>
								{headings.map((heading) => (
									<li key={heading.id} className={active === heading.id ? 'active' : ''}>
										<a href={`#${heading.id}`}>{heading.text}</a>
									</li>
								))}
							</ul>
						</Box>
					)}

					{/* related */}
					{related.length > 0 && (
						<Box className={'side-card related-card'}>
							<h3>{t('journal.article.related')}</h3>
							<ul>
								{related.map((item) => (
									<li key={item._id}>
										<Link href={`/journal/${item.slug}`}>
											<span className={'related-thumb'}>
												<ArticleCover article={item} sizes={'120px'} />
											</span>
											<span className={'related-body'}>
												<strong>{localize(item.title, locale)}</strong>
												<small>
													{t(`journal.categories.${item.category}.short`)} ·{' '}
													{t('journal.minRead', { count: item.readingTime?.en ?? 1 })}
												</small>
											</span>
										</Link>
									</li>
								))}
							</ul>
						</Box>
					)}
				</aside>
			</Box>
		</Stack>
	);
};

export default ArticleView;
