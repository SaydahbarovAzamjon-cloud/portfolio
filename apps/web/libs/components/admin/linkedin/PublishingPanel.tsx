import React, { useState } from 'react';
import Image from 'next/image';
import { useTranslation } from 'next-i18next/pages';
import { useMutation, useQuery } from '@apollo/client';
import { AnimatePresence, motion } from 'motion/react';
import {
	LuCircleAlert,
	LuCircleCheck,
	LuExternalLink,
	LuGlobe,
	LuLoaderCircle,
	LuRotateCw,
	LuSend,
	LuX,
} from 'react-icons/lu';
import { GET_ARTICLE_LINKEDIN, GET_PUBLISHING_HISTORY } from '../../../../apollo/admin/query';
import { CANCEL_LINKEDIN, PUBLISH_ARTICLE, UPDATE_LINKEDIN_POST } from '../../../../apollo/admin/mutation';
import { ArticleLinkedIn, LinkedInPostFormat, PlatformResult, PublishDestination } from '../../../types/admin/linkedin';
import { mediaSrc } from '../../../utils';
import LinkedInConnectionCard, { LinkedInMark, useLinkedInConnection } from './LinkedInConnectionCard';
import PublishingHistory, { PublishStatusBadge } from './PublishingHistory';

/** What the panel needs from the article being edited (unsaved changes included). */
export interface PublishArticle {
	_id: string;
	title: string;
	excerpt: string;
	tags: string[];
	coverUrl?: string;
	status: 'DRAFT' | 'PUBLISHED';
}

interface PublishingPanelProps {
	article: PublishArticle;
	/** saves the editor's changes first; false = it could not */
	onSave: () => Promise<boolean>;
	/** the portfolio side became public */
	onPortfolioPublished: () => void;
}

const LIMIT = 3000;

/** "computer vision" → ComputerVision, like the API. */
const toHashtag = (text: string) =>
	text
		.replace(/^#/, '')
		.split(/[^\p{L}\p{N}_]+/u)
		.filter(Boolean)
		.map((word) => word[0].toUpperCase() + word.slice(1))
		.join('')
		.slice(0, 50);

/** The post text as LinkedIn will show it (same rules as the API). */
const buildText = (
	article: PublishArticle,
	format: LinkedInPostFormat,
	caption: string,
	hashtags: string[],
	url: string,
) => {
	const tags = hashtags.map((tag) => `#${tag}`).join(' ');
	const parts =
		format === 'CUSTOM' ? [caption.trim(), url] : [article.title, article.excerpt, `Read the full article:\n${url}`];
	return [...parts, tags].filter(Boolean).join('\n\n');
};

/**
 * "Publishing & Distribution": where this article goes (portfolio, LinkedIn or both),
 * the LinkedIn version (article link or own caption, hashtags) with a live preview,
 * a confirmation step, each platform's result, retry, and the article's history.
 */
const PublishingPanel = ({ article, onSave, onPortfolioPublished }: PublishingPanelProps) => {
	const { t } = useTranslation('common');
	const { connection } = useLinkedInConnection();
	const [destination, setDestination] = useState<PublishDestination>('BOTH');
	const [edits, setEdits] = useState<{ format: LinkedInPostFormat; caption: string; hashtags: string[] } | null>(null);
	const [tagInput, setTagInput] = useState<string>('');
	const [confirming, setConfirming] = useState<boolean>(false);
	const [busy, setBusy] = useState<boolean>(false);
	const [results, setResults] = useState<PlatformResult[] | null>(null);
	const [problem, setProblem] = useState<string>('');

	/** APOLLO REQUESTS **/
	const { data } = useQuery<{ getArticleLinkedInByAdmin: ArticleLinkedIn }>(GET_ARTICLE_LINKEDIN, {
		variables: { articleId: article._id },
		fetchPolicy: 'network-only',
	});
	const saved = data?.getArticleLinkedInByAdmin;
	const refetchQueries = [
		{ query: GET_ARTICLE_LINKEDIN, variables: { articleId: article._id } },
		{ query: GET_PUBLISHING_HISTORY, variables: { articleId: article._id, limit: 10 } },
	];
	const [updatePost] = useMutation(UPDATE_LINKEDIN_POST);
	const [publishArticle] = useMutation<{ publishArticleByAdmin: { results: PlatformResult[] } }>(PUBLISH_ARTICLE, {
		refetchQueries,
		awaitRefetchQueries: true,
	});
	const [cancelLinkedIn, { loading: cancelling }] = useMutation(CANCEL_LINKEDIN, { refetchQueries });

	// the form shows the saved LinkedIn version until it is edited here
	const format = edits?.format ?? saved?.format ?? 'LINK';
	const caption = edits?.caption ?? saved?.caption ?? '';
	const hashtags = edits?.hashtags ?? saved?.hashtags ?? [];
	const edit = (change: Partial<{ format: LinkedInPostFormat; caption: string; hashtags: string[] }>) =>
		setEdits({ format, caption, hashtags, ...change });

	const linkedinStatus = saved?.status ?? 'DRAFT';
	const linkedinDone = linkedinStatus === 'PUBLISHED' || linkedinStatus === 'PENDING';
	const toLinkedIn = destination !== 'PORTFOLIO' && !linkedinDone;
	const toPortfolio = destination !== 'LINKEDIN' && article.status !== 'PUBLISHED';
	const linkedinReady = Boolean(connection?.configured && connection.connected && !connection.expired);
	const text = buildText(article, format, caption, hashtags, saved?.articleUrl ?? '');

	/** why the button cannot go yet (first reason only) */
	const blocker =
		!toPortfolio && !toLinkedIn
			? t('admin.publish.nothingToDo')
			: toLinkedIn && !linkedinReady
				? t('admin.publish.connectFirst')
				: toLinkedIn && format === 'CUSTOM' && !caption.trim()
					? t('admin.publish.captionNeeded')
					: toLinkedIn && format === 'LINK' && article.status !== 'PUBLISHED' && destination === 'LINKEDIN'
						? t('admin.publish.linkNeedsPortfolio')
						: text.length > LIMIT
							? t('admin.publish.tooLong', { count: text.length, limit: LIMIT })
							: '';

	/** HANDLERS **/
	const addTag = () => {
		const tag = toHashtag(tagInput);
		if (tag && !hashtags.includes(tag) && hashtags.length < 10) edit({ hashtags: [...hashtags, tag] });
		setTagInput('');
	};

	const publish = async (only?: PublishDestination) => {
		setBusy(true);
		setProblem('');
		setResults(null);
		try {
			// 1. the article itself, as written now
			if (!(await onSave())) return;
			const target = only ?? destination;
			// 2. the LinkedIn version
			if (target !== 'PORTFOLIO') {
				await updatePost({ variables: { input: { articleId: article._id, format, caption, hashtags } } });
			}
			// 3. each platform on its own
			const { data: done } = await publishArticle({
				variables: { input: { articleId: article._id, destination: target } },
			});
			const outcome = done?.publishArticleByAdmin.results ?? [];
			setResults(outcome);
			setEdits(null);
			if (outcome.some((item) => item.platform === 'PORTFOLIO' && item.status === 'PUBLISHED')) onPortfolioPublished();
		} catch (err) {
			setProblem(err instanceof Error ? err.message : t('admin.publish.failed'));
		} finally {
			setBusy(false);
			setConfirming(false);
		}
	};

	const host = (() => {
		try {
			return new URL(saved?.articleUrl ?? '').host;
		} catch {
			return '';
		}
	})();

	return (
		<section className={'admin-card publishing-panel'}>
			<span className={'panel-head'}>
				<h2>{t('admin.publish.title')}</h2>
				<span className={'states'}>
					<span>
						<LuGlobe />
						<PublishStatusBadge status={article.status} />
					</span>
					<span>
						<LinkedInMark />
						<PublishStatusBadge status={linkedinStatus} />
						{saved?.postUrl && (
							<a href={saved.postUrl} target={'_blank'} rel={'noreferrer'} aria-label={t('admin.publish.open')}>
								<LuExternalLink />
							</a>
						)}
					</span>
				</span>
			</span>

			{/* where to */}
			<span className={'destinations'} role={'radiogroup'} aria-label={t('admin.publish.where')}>
				{(['PORTFOLIO', 'LINKEDIN', 'BOTH'] as PublishDestination[]).map((value) => (
					<button
						key={value}
						type={'button'}
						role={'radio'}
						aria-checked={destination === value}
						className={destination === value ? 'active' : ''}
						onClick={() => setDestination(value)}
					>
						{value === 'PORTFOLIO' ? <LuGlobe /> : value === 'LINKEDIN' ? <LinkedInMark /> : <LuSend />}
						{t(`admin.publish.dest.${value}`)}
					</button>
				))}
			</span>

			{/* a failed LinkedIn post: why, and try again on its own */}
			{linkedinStatus === 'FAILED' && saved?.lastError && (
				<span className={'admin-notice error linkedin-failed'}>
					<LuCircleAlert />
					<span>
						<strong>{t('admin.publish.linkedinFailed')}</strong>
						<small>{saved.lastError}</small>
					</span>
					<button
						type={'button'}
						className={'admin-secondary'}
						onClick={() => publish('LINKEDIN')}
						disabled={busy || !linkedinReady}
					>
						{busy ? <LuLoaderCircle className={'spin'} /> : <LuRotateCw />}
						{t('admin.publish.retry')}
					</button>
					<button
						type={'button'}
						className={'admin-secondary'}
						onClick={() => cancelLinkedIn({ variables: { articleId: article._id } })}
						disabled={busy || cancelling}
					>
						<LuX />
						{t('admin.publish.cancelLinkedIn')}
					</button>
				</span>
			)}

			{destination !== 'PORTFOLIO' && (
				<div className={'linkedin-side'}>
					<div className={'linkedin-form'}>
						<LinkedInConnectionCard compact />

						{linkedinDone ? (
							<p className={'settings-note'}>{t('admin.publish.alreadyPosted')}</p>
						) : (
							<>
								<span className={'admin-field'}>
									<span>{t('admin.publish.format')}</span>
									<span className={'admin-tabs format-tabs'}>
										{(['LINK', 'CUSTOM'] as LinkedInPostFormat[]).map((value) => (
											<button
												key={value}
												type={'button'}
												className={format === value ? 'active' : ''}
												onClick={() => edit({ format: value })}
											>
												{t(`admin.publish.formats.${value}`)}
											</button>
										))}
									</span>
									<small className={'hint'}>{t(`admin.publish.formatHint.${format}`)}</small>
								</span>

								{format === 'CUSTOM' && (
									<label className={'admin-field'}>
										<span>
											{t('admin.publish.caption')} <b>*</b>
										</span>
										<textarea
											rows={7}
											maxLength={2800}
											value={caption}
											onChange={(event) => edit({ caption: event.target.value })}
											placeholder={t('admin.publish.captionPlaceholder')}
										/>
									</label>
								)}

								<span className={'admin-field'}>
									<span>{t('admin.publish.hashtags')}</span>
									<span className={'tag-box'}>
										{hashtags.map((tag) => (
											<span key={tag} className={'tag-chip'}>
												#{tag}
												<button
													type={'button'}
													onClick={() => edit({ hashtags: hashtags.filter((item) => item !== tag) })}
													aria-label={t('admin.editor.removeTag', { tag })}
												>
													<LuX />
												</button>
											</span>
										))}
										<input
											value={tagInput}
											maxLength={50}
											onChange={(event) => setTagInput(event.target.value)}
											onKeyDown={(event) => {
												if (event.key === 'Enter' || event.key === ',' || event.key === ' ') {
													event.preventDefault();
													addTag();
												}
											}}
											onBlur={addTag}
											placeholder={t('admin.publish.addHashtag')}
										/>
									</span>
								</span>
							</>
						)}
					</div>

					{/* how it will look on LinkedIn */}
					<div className={'linkedin-preview'} aria-label={t('admin.publish.preview')}>
						<small className={'preview-label'}>{t('admin.publish.preview')}</small>
						<div className={'li-post'}>
							<span className={'li-author'}>
								{connection?.picture ? (
									// eslint-disable-next-line @next/next/no-img-element
									<img src={connection.picture} alt={''} referrerPolicy={'no-referrer'} />
								) : (
									<span className={'li-avatar'} />
								)}
								<span>
									<strong>{connection?.name ?? 'Azamjon'}</strong>
									<small>{t('admin.publish.now')}</small>
								</span>
							</span>
							<p className={'li-text'}>
								{(linkedinDone ? saved?.preview : text)
									?.split(/(#[\p{L}\p{N}_]+)/u)
									.map((part, index) =>
										part.startsWith('#') ? (
											<b key={index}>{part}</b>
										) : (
											<React.Fragment key={index}>{part}</React.Fragment>
										),
									)}
							</p>
							<span className={'li-card'}>
								{article.coverUrl && (
									<span className={'li-card-image'}>
										<Image src={mediaSrc(article.coverUrl)} alt={''} fill sizes={'420px'} unoptimized />
									</span>
								)}
								<span className={'li-card-text'}>
									<strong>{article.title}</strong>
									<small>{host}</small>
								</span>
							</span>
						</div>
						<small className={`count ${text.length > LIMIT ? 'over' : ''}`}>
							{text.length} / {LIMIT}
						</small>
					</div>
				</div>
			)}

			<AnimatePresence>
				{(results || problem) && (
					<motion.ul
						className={'publish-results'}
						initial={{ opacity: 0, y: -6 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0 }}
					>
						{problem && (
							<li className={'error'}>
								<LuCircleAlert />
								{problem}
							</li>
						)}
						{results?.map((item) => (
							<li key={item.platform} className={item.status === 'PUBLISHED' ? 'ok' : 'error'}>
								{item.status === 'PUBLISHED' ? <LuCircleCheck /> : <LuCircleAlert />}
								<strong>{t(`admin.publish.dest.${item.platform}`)}</strong>
								<PublishStatusBadge status={item.status} />
								{item.error && <small>{item.error}</small>}
								{item.postUrl && (
									<a href={item.postUrl} target={'_blank'} rel={'noreferrer'}>
										{t('admin.publish.open')}
										<LuExternalLink />
									</a>
								)}
							</li>
						))}
					</motion.ul>
				)}
			</AnimatePresence>

			{/* publish, with a confirmation step (LinkedIn posts are public at once) */}
			<span className={'publish-actions'}>
				{blocker && <small className={'blocker'}>{blocker}</small>}
				{confirming ? (
					<span className={'confirm'}>
						<span>
							{t(`admin.publish.confirm.${toPortfolio && toLinkedIn ? 'BOTH' : toLinkedIn ? 'LINKEDIN' : 'PORTFOLIO'}`)}
						</span>
						<button type={'button'} className={'admin-secondary'} onClick={() => setConfirming(false)} disabled={busy}>
							{t('admin.publish.cancel')}
						</button>
						<button type={'button'} className={'admin-primary'} onClick={() => publish()} disabled={busy}>
							{busy ? <LuLoaderCircle className={'spin'} /> : <LuSend />}
							{t('admin.publish.confirmYes')}
						</button>
					</span>
				) : (
					<button
						type={'button'}
						className={'admin-primary'}
						onClick={() => setConfirming(true)}
						disabled={Boolean(blocker) || busy}
					>
						<LuSend />
						{t('admin.publish.publish')}
					</button>
				)}
			</span>

			<details className={'publish-history-box'}>
				<summary>{t('admin.publish.history')}</summary>
				<PublishingHistory articleId={article._id} limit={10} />
			</details>
		</section>
	);
};

export default PublishingPanel;
