import React, { useRef, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { Box } from '@mui/material';
import { useMutation, useQuery } from '@apollo/client';
import { AnimatePresence, motion } from 'motion/react';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import Markdown from 'react-markdown';
import { IconType } from 'react-icons';
import {
	LuArrowLeft,
	LuBold,
	LuCircleAlert,
	LuCircleCheck,
	LuClock,
	LuCode,
	LuEye,
	LuHeading2,
	LuImagePlus,
	LuItalic,
	LuLink,
	LuList,
	LuListOrdered,
	LuLoaderCircle,
	LuQuote,
	LuSave,
	LuSend,
	LuX,
} from 'react-icons/lu';
import { GET_ALL_ARTICLES_BY_ADMIN, GET_ARTICLE_BY_ADMIN, GET_ARTICLE_LINKEDIN } from '../../../../apollo/admin/query';
import { CREATE_ARTICLE, PUBLISH_ARTICLE, UPDATE_ARTICLE } from '../../../../apollo/admin/mutation';
import { ArticleLinkedIn, PlatformResult } from '../../../types/admin/linkedin';
import { ArticleCategory } from '../../../enums/article.enum';
import { AdminArticle } from '../../../types/admin/dashboard';
import { mediaSrc, slugify, uploadFile } from '../../../utils';
import { useImageCrop } from '../ImageCropper';
import { shownRatio } from '../fields';
import PublishingPanel from '../linkedin/PublishingPanel';
import { LinkedInMark, useLinkedInConnection } from '../linkedin/LinkedInConnectionCard';

const EASE = [0.22, 1, 0.36, 1] as const;
type Lang = 'en' | 'ko';
type Cover = NonNullable<AdminArticle['cover']>;

interface Draft {
	title: Record<Lang, string>;
	excerpt: Record<Lang, string>;
	content: Record<Lang, string>;
	slug: string;
	category: string;
	tags: string[];
	featured: boolean;
	status: 'DRAFT' | 'PUBLISHED';
	cover: Cover | null;
}

const EMPTY: Draft = {
	title: { en: '', ko: '' },
	excerpt: { en: '', ko: '' },
	content: { en: '', ko: '' },
	slug: '',
	category: ArticleCategory.DEVELOPMENT,
	tags: [],
	featured: false,
	status: 'DRAFT',
	cover: null,
};

/** Markdown buttons: what goes before and after the selection (or on each selected line). */
const TOOLS: { key: string; icon: IconType; before: string; after?: string; line?: boolean }[] = [
	{ key: 'h2', icon: LuHeading2, before: '## ', line: true },
	{ key: 'bold', icon: LuBold, before: '**', after: '**' },
	{ key: 'italic', icon: LuItalic, before: '*', after: '*' },
	{ key: 'list', icon: LuList, before: '- ', line: true },
	{ key: 'numbered', icon: LuListOrdered, before: '1. ', line: true },
	{ key: 'quote', icon: LuQuote, before: '> ', line: true },
	{ key: 'code', icon: LuCode, before: '`', after: '`' },
	{ key: 'link', icon: LuLink, before: '[', after: '](https://)' },
];

/** About 200 words a minute, like the API. */
const minutes = (text: string): number => Math.max(1, Math.ceil(text.trim().split(/\s+/).filter(Boolean).length / 200));

/** Write or edit one article: EN / KO text, markdown with preview, and the publication settings. */
const AdminArticleEditor = ({ articleId }: { articleId?: string }) => {
	const { t } = useTranslation('common');
	const router = useRouter();
	const reduceMotion = useReducedMotion();
	const contentRef = useRef<HTMLTextAreaElement>(null);
	const [lang, setLang] = useState<Lang>('en');
	const [draft, setDraft] = useState<Draft>(EMPTY);
	const [loadedId, setLoadedId] = useState<string>('');
	const [slugTouched, setSlugTouched] = useState<boolean>(false);
	const [preview, setPreview] = useState<boolean>(false);
	const [tagInput, setTagInput] = useState<string>('');
	const [uploading, setUploading] = useState<boolean>(false);
	// the picked file shown at once, before the upload finishes
	const [localPreview, setLocalPreview] = useState<string>('');
	const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
	// Publish asks first: LinkedIn too, or the portfolio only?
	const [askLinkedIn, setAskLinkedIn] = useState<boolean>(false);
	const [postingLinkedIn, setPostingLinkedIn] = useState<boolean>(false);

	/** APOLLO REQUESTS **/
	const { loading } = useQuery<{ getArticleByAdmin: AdminArticle }>(GET_ARTICLE_BY_ADMIN, {
		variables: { articleId },
		skip: !articleId,
		fetchPolicy: 'network-only',
		// fill the form once per article
		onCompleted: (data) => {
			const article = data.getArticleByAdmin;
			if (!article || loadedId === article._id) return;
			setLoadedId(article._id);
			setSlugTouched(true);
			setDraft({
				title: { en: article.title.en, ko: article.title.ko ?? '' },
				excerpt: { en: article.excerpt.en, ko: article.excerpt.ko ?? '' },
				content: { en: article.content?.en ?? '', ko: article.content?.ko ?? '' },
				slug: article.slug,
				category: article.category,
				tags: article.tags,
				featured: article.featured,
				status: article.status,
				cover: article.cover ?? null,
			});
		},
	});
	// publishing an article also posts it to LinkedIn (on the server): refresh that panel too
	const refetchQueries = [GET_ALL_ARTICLES_BY_ADMIN, 'GetArticleLinkedInByAdmin', 'GetPublishingHistory'];
	const { connection } = useLinkedInConnection();
	const { data: linkedinData } = useQuery<{ getArticleLinkedInByAdmin: ArticleLinkedIn }>(GET_ARTICLE_LINKEDIN, {
		variables: { articleId },
		skip: !articleId,
	});
	const [publishArticle] = useMutation<{ publishArticleByAdmin: { results: PlatformResult[] } }>(PUBLISH_ARTICLE, {
		refetchQueries: ['GetArticleLinkedInByAdmin', 'GetPublishingHistory'],
	});
	const [createArticle, { loading: creating }] = useMutation(CREATE_ARTICLE, { refetchQueries });
	const [updateArticle, { loading: updating }] = useMutation(UPDATE_ARTICLE, { refetchQueries });
	const saving = creating || updating;

	/** HANDLERS **/
	const setText = (field: 'title' | 'excerpt' | 'content', value: string) => {
		setDraft((current) => {
			const next = { ...current, [field]: { ...current[field], [lang]: value } };
			// the slug follows the English title until it is edited by hand
			if (field === 'title' && lang === 'en' && !slugTouched) next.slug = slugify(value);
			return next;
		});
	};

	const applyTool = (tool: (typeof TOOLS)[number]) => {
		const area = contentRef.current;
		if (!area) return;
		const text = draft.content[lang];
		const { selectionStart: start, selectionEnd: end } = area;
		const selected = text.slice(start, end);
		let insert: string;
		if (tool.line) {
			insert = (selected || t(`admin.editor.tools.${tool.key}`))
				.split('\n')
				.map((row) => `${tool.before}${row}`)
				.join('\n');
		} else {
			insert = `${tool.before}${selected || t(`admin.editor.tools.${tool.key}`)}${tool.after ?? ''}`;
		}
		setText('content', text.slice(0, start) + insert + text.slice(end));
		requestAnimationFrame(() => {
			area.focus();
			area.setSelectionRange(start, start + insert.length);
		});
	};

	const addTag = () => {
		const tag = tagInput.trim().replace(/,$/, '');
		if (tag && !draft.tags.includes(tag) && draft.tags.length < 10) setDraft({ ...draft, tags: [...draft.tags, tag] });
		setTagInput('');
	};

	const uploadCover = async (file: File) => {
		setUploading(true);
		setNotice(null);
		const preview = URL.createObjectURL(file);
		setLocalPreview(preview);
		try {
			// the API's folder names are lower case (UploadFolder in the API)
			const uploaded = await uploadFile(file, 'articles');
			setDraft((current) => ({
				...current,
				cover: { url: uploaded.url, width: uploaded.width, height: uploaded.height, blurDataUrl: uploaded.blurDataUrl },
			}));
		} catch (err) {
			const reason = err instanceof Error && err.message !== 'Upload failed' ? ` (${err.message})` : '';
			setNotice({ kind: 'error', text: `${t('admin.editor.uploadFailed')}${reason}` });
		} finally {
			setUploading(false);
			setLocalPreview('');
			URL.revokeObjectURL(preview);
		}
	};
	// the cover is cropped to the journal cards' shape first (or kept as it is)
	const { pick: pickCover, dialog: cropDialog } = useImageCrop(16 / 10, uploadCover);

	/** the article id when saved, null when not (the publishing panel saves first, then publishes) */
	const save = async (status: 'DRAFT' | 'PUBLISHED'): Promise<string | null> => {
		setNotice(null);
		if (!draft.title.en.trim() || !draft.excerpt.en.trim() || !draft.content.en.trim()) {
			setLang('en');
			setNotice({ kind: 'error', text: t('admin.editor.needEnglish') });
			return null;
		}
		const ko = (value: string) => value.trim() || undefined;
		const input = {
			title: { en: draft.title.en.trim(), ko: ko(draft.title.ko) },
			excerpt: { en: draft.excerpt.en.trim(), ko: ko(draft.excerpt.ko) },
			content: { en: draft.content.en, ko: ko(draft.content.ko) },
			category: draft.category,
			tags: draft.tags,
			featured: draft.featured,
			status,
			...(draft.slug ? { slug: draft.slug } : {}),
			...(draft.cover
				? {
						cover: {
							url: draft.cover.url,
							width: draft.cover.width ?? undefined,
							height: draft.cover.height ?? undefined,
							blurDataUrl: draft.cover.blurDataUrl ?? undefined,
						},
					}
				: {}),
		};
		try {
			if (articleId) {
				await updateArticle({ variables: { input: { _id: articleId, ...input } } });
				setDraft({ ...draft, status });
				setNotice({ kind: 'ok', text: t(status === 'PUBLISHED' ? 'admin.editor.published' : 'admin.editor.saved') });
				return articleId;
			}
			const { data } = await createArticle({ variables: { input } });
			const created = data?.createArticleByAdmin.data;
			if (created?._id) await router.replace(`/admin/journal/${created._id}`);
			return created?._id ?? null;
		} catch (err) {
			const message = err instanceof Error ? err.message : '';
			setNotice({
				kind: 'error',
				text: /slug|duplicate|exist/i.test(message) ? t('admin.editor.slugTaken') : t('admin.editor.saveFailed'),
			});
			return null;
		}
	};

	const linkedinStatus = linkedinData?.getArticleLinkedInByAdmin.status ?? 'DRAFT';
	// first publish, LinkedIn usable, not posted (or being posted) yet
	const canAskLinkedIn =
		draft.status !== 'PUBLISHED' &&
		Boolean(connection?.connected && !connection.expired) &&
		linkedinStatus !== 'PUBLISHED' &&
		linkedinStatus !== 'PENDING';

	const onPublish = () => {
		if (canAskLinkedIn) setAskLinkedIn(true);
		else void save('PUBLISHED');
	};

	/** Yes: portfolio first (the post links to it), then LinkedIn. No: the portfolio only. */
	const publishWith = async (linkedin: boolean) => {
		setAskLinkedIn(false);
		const id = await save('PUBLISHED');
		if (!id || !linkedin) return;
		setPostingLinkedIn(true);
		try {
			const { data } = await publishArticle({ variables: { input: { articleId: id, destination: 'LINKEDIN' } } });
			const result = data?.publishArticleByAdmin.results[0];
			setNotice(
				result?.status === 'PUBLISHED'
					? { kind: 'ok', text: t('admin.publish.ask.done') }
					: { kind: 'error', text: t('admin.publish.ask.linkedinFailed', { error: result?.error ?? '' }) },
			);
		} catch (err) {
			setNotice({
				kind: 'error',
				text: t('admin.publish.ask.linkedinFailed', { error: err instanceof Error ? err.message : '' }),
			});
		} finally {
			setPostingLinkedIn(false);
		}
	};

	if (articleId && loading && !loadedId) return <span className={'admin-spinner centered'} />;

	const rise = (delay: number) => ({
		initial: { opacity: 0, y: reduceMotion ? 0 : 22 },
		animate: { opacity: 1, y: 0 },
		transition: { duration: 0.7, ease: EASE, delay },
	});

	return (
		<Box className={'admin-editor'}>
			<motion.div className={'admin-page-head'} {...rise(0)}>
				<span>
					<button type={'button'} className={'admin-back'} onClick={() => router.push('/admin/journal')}>
						<LuArrowLeft />
						{t('admin.menu.journal')}
					</button>
					<h1>
						{t(articleId ? 'admin.editor.editTitle1' : 'admin.editor.newTitle1')}{' '}
						<span className={'accent'}>{t('admin.editor.title2')}</span>
					</h1>
					<p>{t('admin.editor.subtitle')}</p>
				</span>
			</motion.div>

			<AnimatePresence>
				{notice && (
					<motion.p
						className={`admin-notice ${notice.kind}`}
						role={'status'}
						initial={{ opacity: 0, y: -8 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0, y: -8 }}
					>
						{notice.kind === 'ok' ? <LuCircleCheck /> : <LuCircleAlert />}
						{notice.text}
					</motion.p>
				)}
			</AnimatePresence>

			<Box className={'editor-grid'}>
				{/* the writing side */}
				<motion.section className={'admin-card editor-main'} {...rise(0.1)}>
					<span className={'admin-tabs lang-tabs'}>
						{(['en', 'ko'] as Lang[]).map((value) => (
							<button
								key={value}
								type={'button'}
								className={lang === value ? 'active' : ''}
								onClick={() => setLang(value)}
							>
								{value === 'en' ? 'EN English' : 'KO 한국어'}
							</button>
						))}
					</span>

					<label className={'admin-field'}>
						<span>
							{t('admin.editor.titleLabel')} {lang === 'en' && <b>*</b>}
						</span>
						<input
							value={draft.title[lang]}
							maxLength={160}
							onChange={(event) => setText('title', event.target.value)}
						/>
					</label>
					<label className={'admin-field'}>
						<span>{t('admin.editor.slug')}</span>
						<input
							value={draft.slug}
							maxLength={80}
							onChange={(event) => {
								setSlugTouched(true);
								setDraft({ ...draft, slug: slugify(event.target.value) });
							}}
							placeholder={t('admin.editor.slugAuto')}
						/>
					</label>
					<label className={'admin-field'}>
						<span>
							{t('admin.editor.excerpt')} {lang === 'en' && <b>*</b>}
						</span>
						<textarea
							rows={2}
							maxLength={400}
							value={draft.excerpt[lang]}
							onChange={(event) => setText('excerpt', event.target.value)}
						/>
					</label>

					<span className={'admin-field'}>
						<span className={'content-head'}>
							<span>
								{t('admin.editor.content')} {lang === 'en' && <b>*</b>}
							</span>
							<button
								type={'button'}
								className={`preview-switch ${preview ? 'on' : ''}`}
								onClick={() => setPreview((value) => !value)}
								aria-pressed={preview}
							>
								<LuEye />
								{t('admin.editor.preview')}
								<i />
							</button>
						</span>
						{!preview && (
							<span className={'md-toolbar'}>
								{TOOLS.map((tool) => {
									const Icon = tool.icon;
									return (
										<button
											key={tool.key}
											type={'button'}
											onClick={() => applyTool(tool)}
											title={t(`admin.editor.tools.${tool.key}`)}
											aria-label={t(`admin.editor.tools.${tool.key}`)}
										>
											<Icon />
										</button>
									);
								})}
							</span>
						)}
						{preview ? (
							<div className={'admin-preview'}>
								<Markdown>{draft.content[lang] || t('admin.editor.nothing')}</Markdown>
							</div>
						) : (
							<textarea
								ref={contentRef}
								className={'md-input'}
								rows={18}
								value={draft.content[lang]}
								onChange={(event) => setText('content', event.target.value)}
								placeholder={t('admin.editor.contentPlaceholder')}
							/>
						)}
					</span>
				</motion.section>

				{/* publication settings */}
				<motion.aside className={'admin-card editor-side'} {...rise(0.2)}>
					<h2>{t('admin.editor.settings')}</h2>

					<span className={'admin-field'}>
						<span>{t('admin.editor.status')}</span>
						<span className={`status-pill ${draft.status.toLowerCase()}`}>
							{t(`admin.journal.status.${draft.status}`)}
						</span>
					</span>

					<label className={'admin-field'}>
						<span>{t('admin.journal.category')}</span>
						<select value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })}>
							{Object.values(ArticleCategory).map((value) => (
								<option key={value} value={value}>
									{t(`journal.categories.${value}.name`)}
								</option>
							))}
						</select>
					</label>

					<span className={'admin-field'}>
						<span>{t('admin.editor.tags')}</span>
						<span className={'tag-box'}>
							{draft.tags.map((tag) => (
								<span key={tag} className={'tag-chip'}>
									{tag}
									<button
										type={'button'}
										onClick={() => setDraft({ ...draft, tags: draft.tags.filter((item) => item !== tag) })}
										aria-label={t('admin.editor.removeTag', { tag })}
									>
										<LuX />
									</button>
								</span>
							))}
							<input
								value={tagInput}
								maxLength={40}
								onChange={(event) => setTagInput(event.target.value)}
								onKeyDown={(event) => {
									if (event.key === 'Enter' || event.key === ',') {
										event.preventDefault();
										addTag();
									}
								}}
								onBlur={addTag}
								placeholder={t('admin.editor.addTag')}
							/>
						</span>
					</span>

					<label className={'admin-switch'}>
						<span>{t('admin.journal.col.featured')}</span>
						<input
							type={'checkbox'}
							checked={draft.featured}
							onChange={(event) => setDraft({ ...draft, featured: event.target.checked })}
						/>
						<i />
					</label>

					<span className={'admin-field'}>
						{cropDialog}
						<span>{t('admin.editor.cover')}</span>
						<label
							className={`cover-drop ${draft.cover || localPreview ? 'has-image' : ''} ${uploading ? 'uploading' : ''}`}
							style={{ aspectRatio: shownRatio(draft.cover) }}
						>
							{localPreview ? (
								// eslint-disable-next-line @next/next/no-img-element
								<img src={localPreview} alt={''} className={'cover-local'} />
							) : draft.cover ? (
								<Image src={mediaSrc(draft.cover.url)} alt={''} fill sizes={'360px'} unoptimized />
							) : (
								<span className={'cover-empty'}>
									{uploading ? <LuLoaderCircle className={'spin'} /> : <LuImagePlus />}
									{t('admin.editor.coverPick')}
								</span>
							)}
							<input type={'file'} accept={'image/png,image/jpeg,image/webp'} onChange={pickCover} hidden />
						</label>
						{draft.cover && (
							<button type={'button'} className={'cover-remove'} onClick={() => setDraft({ ...draft, cover: null })}>
								<LuX />
								{t('admin.editor.coverRemove')}
							</button>
						)}
					</span>

					<span className={'reading-time'}>
						<LuClock />
						{t('journal.minRead', { count: minutes(draft.content[lang]) })}
					</span>

					<span className={'editor-actions'}>
						<button
							type={'button'}
							className={'admin-secondary'}
							onClick={() => void save('DRAFT')}
							disabled={saving || uploading}
						>
							<LuSave />
							{t('admin.editor.saveDraft')}
						</button>
						<button
							type={'button'}
							className={'admin-primary'}
							onClick={onPublish}
							disabled={saving || uploading || postingLinkedIn || askLinkedIn}
						>
							{saving || postingLinkedIn ? <LuLoaderCircle className={'spin'} /> : <LuSend />}
							{t(draft.status === 'PUBLISHED' ? 'admin.editor.update' : 'admin.editor.publish')}
						</button>
					</span>

					{/* Publish: LinkedIn too? */}
					<AnimatePresence>
						{askLinkedIn && (
							<motion.span
								className={'linkedin-ask'}
								role={'dialog'}
								aria-label={t('admin.publish.ask.question')}
								initial={{ opacity: 0, y: -6 }}
								animate={{ opacity: 1, y: 0 }}
								exit={{ opacity: 0, y: -6 }}
							>
								<strong>
									<LinkedInMark />
									{t('admin.publish.ask.question')}
								</strong>
								<small>{t('admin.publish.ask.text')}</small>
								<span className={'answers'}>
									<button
										type={'button'}
										className={'admin-primary linkedin-button'}
										onClick={() => void publishWith(true)}
									>
										{t('admin.publish.ask.yes')}
									</button>
									<button type={'button'} className={'admin-secondary'} onClick={() => void publishWith(false)}>
										{t('admin.publish.ask.no')}
									</button>
								</span>
								<button
									type={'button'}
									className={'close'}
									onClick={() => setAskLinkedIn(false)}
									aria-label={t('admin.publish.cancel')}
								>
									<LuX />
								</button>
							</motion.span>
						)}
					</AnimatePresence>
				</motion.aside>
			</Box>

			{/* where the article goes: portfolio, LinkedIn or both (once it exists) */}
			<motion.div {...rise(0.3)}>
				{articleId ? (
					<PublishingPanel
						article={{
							_id: articleId,
							title: draft.title.en,
							excerpt: draft.excerpt.en,
							tags: draft.tags,
							coverUrl: draft.cover?.url,
							status: draft.status,
						}}
						onSave={async () => Boolean(await save(draft.status))}
						onPortfolioPublished={() => setDraft((current) => ({ ...current, status: 'PUBLISHED' }))}
					/>
				) : (
					<p className={'admin-card publishing-later'}>{t('admin.publish.saveFirst')}</p>
				)}
			</motion.div>
		</Box>
	);
};

export default AdminArticleEditor;
