import React, { useRef, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { Box } from '@mui/material';
import { useMutation, useQuery } from '@apollo/client';
import { AnimatePresence, motion } from 'motion/react';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import {
	LuCheck,
	LuChevronLeft,
	LuChevronRight,
	LuCopy,
	LuExternalLink,
	LuFileText,
	LuLoaderCircle,
	LuTrash2,
	LuUpload,
} from 'react-icons/lu';
import { GET_UPLOADS_BY_ADMIN } from '../../../../apollo/admin/query';
import { REMOVE_UPLOAD } from '../../../../apollo/admin/mutation';
import { MediaFile, MediaFiles, UploadFolderKey } from '../../../types/admin/dashboard';
import { formatDay, uploadFile } from '../../../utils';

const EASE = [0.22, 1, 0.36, 1] as const;
const PAGE = 24;
/** Folder tabs: the GraphQL enum, and the folder name the upload endpoint takes. */
const FOLDERS: { key: string; folder?: UploadFolderKey }[] = [
	{ key: 'all' },
	{ key: 'profile', folder: 'PROFILE' },
	{ key: 'projects', folder: 'PROJECTS' },
	{ key: 'articles', folder: 'ARTICLES' },
	{ key: 'experience', folder: 'EXPERIENCE' },
	{ key: 'education', folder: 'EDUCATION' },
	{ key: 'skills', folder: 'SKILLS' },
	{ key: 'other', folder: 'OTHER' },
];

/** 1536000 → "1.5 MB" */
const fileSize = (bytes: number) => {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
	return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

/** How many files a folder has (one tiny request per tab). */
const useCount = (folder?: UploadFolderKey) => {
	const { data } = useQuery<{ getUploadsByAdmin: MediaFiles }>(GET_UPLOADS_BY_ADMIN, {
		variables: { input: { limit: 1, ...(folder ? { folder } : {}) } },
		fetchPolicy: 'cache-and-network',
	});
	return data?.getUploadsByAdmin.metaCounter?.[0]?.total ?? 0;
};

/** Every uploaded file: see where it is used, open it, copy its link, delete the unused ones, upload new ones. */
const AdminMedia = () => {
	const { t } = useTranslation('common');
	const { locale } = useRouter();
	const reduceMotion = useReducedMotion();
	const inputRef = useRef<HTMLInputElement>(null);
	const [tab, setTab] = useState<string>('all');
	const [page, setPage] = useState<number>(1);
	const [copied, setCopied] = useState<string>('');
	const [confirming, setConfirming] = useState<string>('');
	const [uploading, setUploading] = useState<number>(0);
	const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

	/** APOLLO REQUESTS **/
	const folder = FOLDERS.find((item) => item.key === tab)?.folder;
	const { data, loading, refetch } = useQuery<{ getUploadsByAdmin: MediaFiles }>(GET_UPLOADS_BY_ADMIN, {
		variables: { input: { page, limit: PAGE, ...(folder ? { folder } : {}) } },
		fetchPolicy: 'cache-and-network',
	});
	const counts: Record<string, number> = {
		all: useCount(),
		profile: useCount('PROFILE'),
		projects: useCount('PROJECTS'),
		articles: useCount('ARTICLES'),
		experience: useCount('EXPERIENCE'),
		education: useCount('EDUCATION'),
		skills: useCount('SKILLS'),
		other: useCount('OTHER'),
	};
	const [removeUpload, { loading: removing }] = useMutation(REMOVE_UPLOAD, {
		// the profile may lose a file too (CV, portfolio, portrait), so read it again
		refetchQueries: [GET_UPLOADS_BY_ADMIN, 'GetProfile'],
	});

	const files = data?.getUploadsByAdmin.list ?? [];
	const total = data?.getUploadsByAdmin.metaCounter?.[0]?.total ?? 0;
	const pages = Math.max(1, Math.ceil(total / PAGE));

	// used by the Profile alone: it can be deleted from both places at once
	const onlyProfile = (file: MediaFile) => {
		const used = file.usedIn ?? [];
		return used.length > 0 && used.every((place) => place === 'Profile');
	};

	/** HANDLERS **/
	const copyLink = async (file: MediaFile) => {
		await navigator.clipboard.writeText(file.url);
		setCopied(file._id);
		window.setTimeout(() => setCopied(''), 1600);
	};

	const remove = async (file: MediaFile) => {
		// the first click asks, the second deletes
		if (confirming !== file._id) {
			setConfirming(file._id);
			return;
		}
		setConfirming('');
		try {
			// a file used only by the Profile is taken off it too, then deleted
			const detach = onlyProfile(file);
			await removeUpload({ variables: { uploadId: file._id, detach } });
			setNotice({ kind: 'ok', text: t('admin.media.removed') });
		} catch (err) {
			setNotice({ kind: 'error', text: err instanceof Error ? err.message : t('admin.media.removeFailed') });
		}
	};

	// new files go into the open folder (or "other" on the All tab), as they are: no cropping here
	const upload = async (event: React.ChangeEvent<HTMLInputElement>) => {
		const picked = Array.from(event.target.files ?? []);
		event.target.value = '';
		if (!picked.length) return;
		setNotice(null);
		setUploading(picked.length);
		const target = tab === 'all' ? 'other' : tab;
		let failed = 0;
		for (const file of picked) {
			try {
				await uploadFile(file, target);
			} catch {
				failed += 1;
			}
			setUploading((left) => left - 1);
		}
		setPage(1);
		await refetch();
		setNotice(
			failed
				? { kind: 'error', text: t('admin.media.uploadSome', { failed, count: picked.length }) }
				: { kind: 'ok', text: t('admin.media.uploaded', { count: picked.length }) },
		);
	};

	const renderFile = (file: MediaFile, index: number) => {
		const isImage = file.mimeType.startsWith('image/');
		const used = file.usedIn ?? [];
		return (
			<motion.li
				key={file._id}
				layout
				className={`media-card ${used.length ? 'used' : ''}`}
				initial={{ opacity: 0, y: reduceMotion ? 0 : 18 }}
				animate={{ opacity: 1, y: 0 }}
				exit={{ opacity: 0, scale: 0.94 }}
				transition={{ duration: 0.45, ease: EASE, delay: Math.min(index, 12) * 0.03 }}
			>
				<a className={'media-thumb'} href={file.url} target={'_blank'} rel={'noreferrer'}>
					{isImage ? (
						<Image
							src={file.url}
							alt={file.originalName}
							fill
							sizes={'280px'}
							unoptimized
							placeholder={file.blurDataUrl ? 'blur' : 'empty'}
							blurDataURL={file.blurDataUrl ?? undefined}
						/>
					) : (
						<span className={'media-pdf'}>
							<LuFileText />
							PDF
						</span>
					)}
					<span className={'media-folder'}>{t(`admin.media.folders.${file.folder.toLowerCase()}`)}</span>
				</a>

				<span className={'media-info'}>
					<strong title={file.originalName}>{file.originalName}</strong>
					<small>
						{fileSize(file.size)}
						{file.width && file.height ? ` · ${file.width}×${file.height}` : ''} · {formatDay(file.createdAt, locale)}
					</small>
				</span>

				<span className={'media-used'}>
					{used.length ? (
						used.map((place) => (
							<span key={place} className={'used-chip'}>
								{place}
							</span>
						))
					) : (
						<span className={'unused-chip'}>{t('admin.media.unused')}</span>
					)}
				</span>

				<span className={'media-actions'}>
					<a href={file.url} target={'_blank'} rel={'noreferrer'} aria-label={t('admin.media.open')}>
						<LuExternalLink />
					</a>
					<button type={'button'} onClick={() => copyLink(file)} aria-label={t('admin.media.copy')}>
						{copied === file._id ? <LuCheck /> : <LuCopy />}
					</button>
					<button
						type={'button'}
						className={`danger ${confirming === file._id ? 'confirm' : ''}`}
						onClick={() => remove(file)}
						onBlur={() => setConfirming('')}
						disabled={(!!used.length && !onlyProfile(file)) || removing}
						title={
							onlyProfile(file) ? t('admin.media.removeFromProfile') : used.length ? t('admin.media.inUse') : undefined
						}
						aria-label={t('admin.media.remove')}
					>
						<LuTrash2 />
						{confirming === file._id && (
							<em>{onlyProfile(file) ? t('admin.media.sureProfile') : t('admin.media.sure')}</em>
						)}
					</button>
				</span>
			</motion.li>
		);
	};

	return (
		<Box className={'admin-media'}>
			<motion.div
				className={'admin-page-head'}
				initial={{ opacity: 0, y: reduceMotion ? 0 : 20 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.7, ease: EASE }}
			>
				<span>
					<h1>{t('admin.menu.media')}</h1>
					<p>{t('admin.media.subtitle')}</p>
				</span>
				<button
					type={'button'}
					className={'admin-primary'}
					onClick={() => inputRef.current?.click()}
					disabled={uploading > 0}
				>
					{uploading > 0 ? <LuLoaderCircle className={'spin'} /> : <LuUpload />}
					{uploading > 0 ? t('admin.media.uploading', { count: uploading }) : t('admin.media.upload')}
				</button>
				<input
					ref={inputRef}
					type={'file'}
					accept={'image/png,image/jpeg,image/webp,application/pdf'}
					multiple
					hidden
					onChange={upload}
				/>
			</motion.div>

			<motion.section
				className={'admin-card'}
				initial={{ opacity: 0, y: reduceMotion ? 0 : 24 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.7, ease: EASE, delay: 0.1 }}
			>
				<span className={'admin-toolbar'}>
					<span className={'admin-tabs'}>
						{FOLDERS.map((item) => (
							<button
								key={item.key}
								type={'button'}
								className={tab === item.key ? 'active' : ''}
								onClick={() => {
									setTab(item.key);
									setPage(1);
								}}
							>
								{t(`admin.media.folders.${item.key}`)} ({counts[item.key]})
							</button>
						))}
					</span>
				</span>

				<AnimatePresence>
					{notice && (
						<motion.p
							className={`admin-notice ${notice.kind}`}
							initial={{ opacity: 0, y: -6 }}
							animate={{ opacity: 1, y: 0 }}
							exit={{ opacity: 0 }}
						>
							{notice.text}
						</motion.p>
					)}
				</AnimatePresence>

				<ul className={'media-grid'}>
					<AnimatePresence initial={false}>{files.map((file, index) => renderFile(file, index))}</AnimatePresence>
				</ul>
				{!loading && files.length === 0 && <p className={'admin-empty'}>{t('admin.media.empty')}</p>}

				<span className={'admin-pager'}>
					<small>{t('admin.media.showing', { count: files.length, total })}</small>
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

export default AdminMedia;
