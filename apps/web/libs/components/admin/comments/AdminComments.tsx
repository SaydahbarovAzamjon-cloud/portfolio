import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { Box } from '@mui/material';
import { useMutation, useQuery } from '@apollo/client';
import { AnimatePresence, motion } from 'motion/react';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import {
	LuBadgeCheck,
	LuChevronLeft,
	LuChevronRight,
	LuEye,
	LuEyeOff,
	LuLoaderCircle,
	LuReply,
	LuSend,
	LuTrash2,
} from 'react-icons/lu';
import { GET_COMMENTS_BY_ADMIN } from '../../../../apollo/admin/query';
import { REMOVE_COMMENT, REPLY_COMMENT, UPDATE_COMMENT_STATUS } from '../../../../apollo/admin/mutation';
import { AdminComment, AdminComments as AdminCommentsData, CommentStatus } from '../../../types/admin/dashboard';
import { formatDay, localize } from '../../../utils';
import portrait from '../../../../public/img/home/about-portrait.webp';

const EASE = [0.22, 1, 0.36, 1] as const;
const PAGE = 15;
const TABS: { key: string; status?: CommentStatus }[] = [
	{ key: 'all' },
	{ key: 'visible', status: 'APPROVED' },
	{ key: 'hidden', status: 'REJECTED' },
	{ key: 'spam', status: 'SPAM' },
];

/** How many comments a tab has (one tiny request per tab). */
const useCount = (status?: CommentStatus) => {
	const { data } = useQuery<{ getCommentsByAdmin: AdminCommentsData }>(GET_COMMENTS_BY_ADMIN, {
		variables: { input: { limit: 1, ...(status ? { status } : {}) } },
		fetchPolicy: 'cache-and-network',
	});
	return data?.getCommentsByAdmin.metaCounter?.[0]?.total ?? 0;
};

/** Every comment: read, reply as the author, hide / show, delete. */
const AdminComments = () => {
	const { t } = useTranslation('common');
	const { locale } = useRouter();
	const reduceMotion = useReducedMotion();
	const [tab, setTab] = useState<string>('all');
	const [page, setPage] = useState<number>(1);
	const [replyTo, setReplyTo] = useState<string>('');
	const [replyText, setReplyText] = useState<string>('');

	/** APOLLO REQUESTS **/
	const status = TABS.find((item) => item.key === tab)?.status;
	const { data, loading } = useQuery<{ getCommentsByAdmin: AdminCommentsData }>(GET_COMMENTS_BY_ADMIN, {
		variables: { input: { page, limit: PAGE, ...(status ? { status } : {}) } },
		fetchPolicy: 'cache-and-network',
	});
	const counts: Record<string, number> = {
		all: useCount(),
		visible: useCount('APPROVED'),
		hidden: useCount('REJECTED'),
		spam: useCount('SPAM'),
	};
	const refetchQueries = [GET_COMMENTS_BY_ADMIN];
	const [updateStatus] = useMutation(UPDATE_COMMENT_STATUS, { refetchQueries });
	const [removeComment] = useMutation(REMOVE_COMMENT, { refetchQueries });
	const [replyComment, { loading: replying }] = useMutation(REPLY_COMMENT, { refetchQueries });

	const comments = data?.getCommentsByAdmin.list ?? [];
	const total = data?.getCommentsByAdmin.metaCounter?.[0]?.total ?? 0;
	const pages = Math.max(1, Math.ceil(total / PAGE));
	// replies on this page sit under their comment
	const repliesOf = (id: string) => comments.filter((item) => item.parentId === id);
	const topLevel = comments.filter(
		(item) => !item.parentId || !comments.some((parent) => parent._id === item.parentId),
	);

	/** HANDLERS **/
	const setStatus = (id: string, next: CommentStatus) =>
		updateStatus({ variables: { input: { _id: id, status: next } } });
	const remove = async (comment: AdminComment) => {
		if (!window.confirm(t('admin.comments.confirmDelete', { name: comment.authorName }))) return;
		await removeComment({ variables: { commentId: comment._id } });
	};
	const sendReply = async (event: React.FormEvent, commentId: string) => {
		event.preventDefault();
		if (!replyText.trim()) return;
		await replyComment({ variables: { input: { commentId, content: replyText.trim() } } });
		setReplyText('');
		setReplyTo('');
	};

	const renderComment = (comment: AdminComment, nested = false) => {
		const visible = comment.status === 'APPROVED';
		return (
			<motion.li
				key={comment._id}
				className={`admin-comment ${nested ? 'nested' : ''} ${visible ? '' : 'dimmed'}`}
				layout={!reduceMotion}
				initial={{ opacity: 0, y: reduceMotion ? 0 : 12 }}
				animate={{ opacity: 1, y: 0 }}
				exit={{ opacity: 0, x: reduceMotion ? 0 : -30 }}
				transition={{ duration: 0.4, ease: EASE }}
			>
				{comment.isOwnerReply ? (
					<span className={'comment-avatar photo'}>
						<Image src={portrait} alt={''} fill sizes={'40px'} />
					</span>
				) : (
					<span className={'comment-avatar'}>{comment.authorName.charAt(0).toUpperCase()}</span>
				)}
				<span className={'comment-main'}>
					<span className={'comment-top'}>
						<strong>{comment.authorName}</strong>
						{comment.isOwnerReply && (
							<span className={'owner-badge'}>
								<LuBadgeCheck />
								{t('journal.article.author')}
							</span>
						)}
						{!visible && <span className={'state-badge'}>{t(`admin.comments.state.${comment.status}`)}</span>}
						{comment.authorEmail && <small className={'comment-email'}>{comment.authorEmail}</small>}
						<small>{formatDay(comment.createdAt, locale)}</small>
					</span>
					{comment.article && !nested && (
						<Link href={`/journal/${comment.article.slug}`} target={'_blank'} className={'comment-article'}>
							{localize(comment.article.title, locale)}
						</Link>
					)}
					<p>{comment.content}</p>
					<span className={'comment-actions'}>
						{!comment.isOwnerReply && !nested && (
							<button type={'button'} onClick={() => setReplyTo(replyTo === comment._id ? '' : comment._id)}>
								<LuReply />
								{t('admin.comments.reply')}
							</button>
						)}
						<button type={'button'} onClick={() => setStatus(comment._id, visible ? 'REJECTED' : 'APPROVED')}>
							{visible ? <LuEyeOff /> : <LuEye />}
							{t(visible ? 'admin.overview.hide' : 'admin.overview.show')}
						</button>
						{!comment.isOwnerReply && comment.status !== 'SPAM' && (
							<button type={'button'} onClick={() => setStatus(comment._id, 'SPAM')}>
								{t('admin.comments.spam')}
							</button>
						)}
						<button type={'button'} className={'danger'} onClick={() => remove(comment)}>
							<LuTrash2 />
							{t('admin.overview.delete')}
						</button>
					</span>

					<AnimatePresence>
						{replyTo === comment._id && (
							<motion.form
								className={'reply-box'}
								onSubmit={(event) => sendReply(event, comment._id)}
								initial={{ opacity: 0, height: 0 }}
								animate={{ opacity: 1, height: 'auto' }}
								exit={{ opacity: 0, height: 0 }}
								transition={{ duration: 0.3, ease: EASE }}
							>
								<textarea
									autoFocus
									rows={3}
									maxLength={2000}
									value={replyText}
									onChange={(event) => setReplyText(event.target.value)}
									placeholder={t('admin.comments.replyPlaceholder', { name: comment.authorName })}
								/>
								<span>
									<small>{t('admin.comments.replyNote')}</small>
									<button type={'submit'} className={'admin-primary'} disabled={replying || !replyText.trim()}>
										{replying ? <LuLoaderCircle className={'spin'} /> : <LuSend />}
										{t('admin.comments.sendReply')}
									</button>
								</span>
							</motion.form>
						)}
					</AnimatePresence>

					{!nested && repliesOf(comment._id).length > 0 && (
						<ul className={'comment-replies'}>{repliesOf(comment._id).map((reply) => renderComment(reply, true))}</ul>
					)}
				</span>
			</motion.li>
		);
	};

	return (
		<Box className={'admin-comments'}>
			<motion.div
				className={'admin-page-head'}
				initial={{ opacity: 0, y: reduceMotion ? 0 : 20 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.7, ease: EASE }}
			>
				<span>
					<h1>{t('admin.menu.comments')}</h1>
					<p>{t('admin.comments.subtitle')}</p>
				</span>
			</motion.div>

			<motion.section
				className={'admin-card'}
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
								{t(`admin.comments.tabs.${item.key}`)} ({counts[item.key]})
							</button>
						))}
					</span>
				</span>

				<ul className={'admin-comment-list'}>
					<AnimatePresence initial={false}>{topLevel.map((comment) => renderComment(comment))}</AnimatePresence>
				</ul>
				{!loading && comments.length === 0 && <p className={'admin-empty'}>{t('admin.overview.noComments')}</p>}

				<span className={'admin-pager'}>
					<small>{t('admin.comments.showing', { count: comments.length, total })}</small>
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

export default AdminComments;
