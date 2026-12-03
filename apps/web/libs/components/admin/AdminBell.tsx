import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { useQuery } from '@apollo/client';
import { AnimatePresence, motion } from 'motion/react';
import { LuBell, LuCheckCheck, LuMail, LuMessageSquare } from 'react-icons/lu';
import { GET_COMMENTS_BY_ADMIN, GET_CONTACT_MESSAGES } from '../../../apollo/admin/query';
import { AdminComments, ContactMessages } from '../../types/admin/dashboard';
import { localize } from '../../utils';

/** "5 min ago", "3 h ago", "2 d ago" */
const ago = (date: string, locale?: string) => {
	const minutes = Math.max(1, Math.round((Date.now() - new Date(date).getTime()) / 60000));
	const format = new Intl.RelativeTimeFormat(locale === 'ko' ? 'ko' : 'en', { numeric: 'auto', style: 'short' });
	if (minutes < 60) return format.format(-minutes, 'minute');
	if (minutes < 60 * 24) return format.format(-Math.round(minutes / 60), 'hour');
	return format.format(-Math.round(minutes / 60 / 24), 'day');
};

/** The top bar bell: what needs attention (new messages, comments waiting), each one a link. */
const AdminBell = ({ count }: { count: number }) => {
	const { t } = useTranslation('common');
	const { locale } = useRouter();
	const [open, setOpen] = useState<boolean>(false);
	const boxRef = useRef<HTMLSpanElement>(null);

	/** APOLLO REQUESTS **/
	const { data: messages } = useQuery<{ getContactMessagesByAdmin: ContactMessages }>(GET_CONTACT_MESSAGES, {
		variables: { input: { limit: 5, status: 'NEW' } },
		skip: !open,
		fetchPolicy: 'cache-and-network',
	});
	const { data: comments } = useQuery<{ getCommentsByAdmin: AdminComments }>(GET_COMMENTS_BY_ADMIN, {
		variables: { input: { limit: 5, status: 'PENDING' } },
		skip: !open,
		fetchPolicy: 'cache-and-network',
	});
	const newMessages = messages?.getContactMessagesByAdmin.list ?? [];
	const waiting = comments?.getCommentsByAdmin.list ?? [];

	/** LIFECYCLES **/
	useEffect(() => {
		if (!open) return;
		const close = (event: MouseEvent | KeyboardEvent) => {
			if (event instanceof KeyboardEvent ? event.key === 'Escape' : !boxRef.current?.contains(event.target as Node)) {
				setOpen(false);
			}
		};
		document.addEventListener('mousedown', close);
		document.addEventListener('keydown', close);
		return () => {
			document.removeEventListener('mousedown', close);
			document.removeEventListener('keydown', close);
		};
	}, [open]);

	return (
		<span className={'topbar-bell-box'} ref={boxRef}>
			<button
				type={'button'}
				className={`topbar-bell ${open ? 'open' : ''}`}
				onClick={() => setOpen(!open)}
				aria-expanded={open}
				aria-label={t('admin.todo', { count })}
			>
				<LuBell />
				{count > 0 && <b>{count > 99 ? '99+' : count}</b>}
			</button>

			<AnimatePresence>
				{open && (
					<motion.div
						className={'bell-panel'}
						initial={{ opacity: 0, y: -8, scale: 0.97 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: -6, scale: 0.98 }}
						transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
					>
						<strong className={'bell-title'}>{t('admin.bell.title')}</strong>

						{newMessages.length === 0 && waiting.length === 0 ? (
							<p className={'bell-empty'}>
								<LuCheckCheck />
								{t('admin.bell.empty')}
							</p>
						) : (
							<ul>
								{newMessages.map((message) => (
									<li key={message._id}>
										<Link href={`/admin/messages?open=${message._id}`} onClick={() => setOpen(false)}>
											<span className={'bell-icon'}>
												<LuMail />
											</span>
											<span className={'bell-text'}>
												<strong>{message.name}</strong>
												<small>{message.subject || message.message}</small>
											</span>
											<time>{ago(message.createdAt, locale)}</time>
										</Link>
									</li>
								))}
								{waiting.map((comment) => (
									<li key={comment._id}>
										<Link href={'/admin/comments'} onClick={() => setOpen(false)}>
											<span className={'bell-icon comment'}>
												<LuMessageSquare />
											</span>
											<span className={'bell-text'}>
												<strong>
													{comment.authorName} · {localize(comment.article?.title, locale)}
												</strong>
												<small>{comment.content}</small>
											</span>
											<time>{ago(comment.createdAt, locale)}</time>
										</Link>
									</li>
								))}
							</ul>
						)}

						<span className={'bell-links'}>
							<Link href={'/admin/messages'} onClick={() => setOpen(false)}>
								{t('admin.bell.allMessages')}
							</Link>
							<Link href={'/admin/comments'} onClick={() => setOpen(false)}>
								{t('admin.bell.allComments')}
							</Link>
						</span>
					</motion.div>
				)}
			</AnimatePresence>
		</span>
	);
};

export default AdminBell;
