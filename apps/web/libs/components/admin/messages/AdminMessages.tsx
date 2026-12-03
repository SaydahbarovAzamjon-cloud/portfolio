import React, { useState } from 'react';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { Box } from '@mui/material';
import { useApolloClient, useMutation, useQuery } from '@apollo/client';
import { AnimatePresence, motion } from 'motion/react';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import { LuArchive, LuArrowLeft, LuCheck, LuInbox, LuMail, LuReply, LuShieldAlert, LuTrash2 } from 'react-icons/lu';
import { GET_CONTACT_MESSAGE, GET_CONTACT_MESSAGES, GET_DASHBOARD } from '../../../../apollo/admin/query';
import { REMOVE_MESSAGE, UPDATE_MESSAGE_STATUS } from '../../../../apollo/admin/mutation';
import { ContactMessage, ContactMessages, ContactMessageStatus } from '../../../types/admin/dashboard';

const EASE = [0.22, 1, 0.36, 1] as const;
const TABS: { key: string; status?: ContactMessageStatus }[] = [
	{ key: 'all' },
	{ key: 'new', status: 'NEW' },
	{ key: 'read', status: 'READ' },
	{ key: 'replied', status: 'REPLIED' },
	{ key: 'archived', status: 'ARCHIVED' },
	{ key: 'spam', status: 'SPAM' },
];

/** "Nov 28, 2:14 PM" / "11.28 14:14". */
const when = (date: string, locale: string | undefined): string =>
	new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
		month: 'short',
		day: 'numeric',
		hour: 'numeric',
		minute: '2-digit',
	}).format(new Date(date));

/** The contact-form inbox: a list on the left, the open message on the right. */
const AdminMessages = () => {
	const { t } = useTranslation('common');
	const router = useRouter();
	const { locale } = router;
	const reduceMotion = useReducedMotion();
	const client = useApolloClient();
	const [tab, setTab] = useState<string>('all');
	// a message chosen here, or the one the bell linked to (?open=<id>)
	const [chosen, setChosen] = useState<string | null>(null);
	const linked = typeof router.query.open === 'string' ? router.query.open : '';
	const openId = chosen ?? linked;
	const setOpenId = (id: string) => setChosen(id);

	/** APOLLO REQUESTS **/
	const status = TABS.find((item) => item.key === tab)?.status;
	const { data, loading, refetch } = useQuery<{ getContactMessagesByAdmin: ContactMessages }>(GET_CONTACT_MESSAGES, {
		variables: { input: { limit: 50, ...(status ? { status } : {}) } },
		fetchPolicy: 'cache-and-network',
	});
	// opening a message marks it read on the API, so the list and the bell refresh after it
	const { data: openData } = useQuery<{ getContactMessageByAdmin: ContactMessage }>(GET_CONTACT_MESSAGE, {
		variables: { messageId: openId },
		skip: !openId,
		fetchPolicy: 'network-only',
		onCompleted: () => {
			void refetch();
			void client.refetchQueries({ include: [GET_DASHBOARD] });
		},
	});
	const refetchQueries = [GET_CONTACT_MESSAGES, GET_DASHBOARD];
	const [updateStatus] = useMutation(UPDATE_MESSAGE_STATUS, { refetchQueries });
	const [removeMessage] = useMutation(REMOVE_MESSAGE, { refetchQueries });

	const messages = data?.getContactMessagesByAdmin.list ?? [];
	const open = openData?.getContactMessageByAdmin;

	/** HANDLERS **/
	const setStatus = (next: ContactMessageStatus) => {
		if (open) void updateStatus({ variables: { input: { _id: open._id, status: next } } });
	};
	const reply = () => {
		if (!open) return;
		window.location.href = `mailto:${open.email}?subject=${encodeURIComponent(`Re: ${open.subject}`)}`;
		setStatus('REPLIED');
	};
	const remove = async () => {
		if (!open || !window.confirm(t('admin.messages.confirmDelete', { name: open.name }))) return;
		await removeMessage({ variables: { messageId: open._id } });
		setOpenId('');
	};

	return (
		<Box className={`admin-messages ${openId ? 'reading' : ''}`}>
			<motion.div
				className={'admin-page-head'}
				initial={{ opacity: 0, y: reduceMotion ? 0 : 20 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.7, ease: EASE }}
			>
				<span>
					<h1>{t('admin.menu.messages')}</h1>
					<p>{t('admin.messages.subtitle')}</p>
				</span>
			</motion.div>

			<span className={'admin-tabs message-tabs'}>
				{TABS.map((item) => (
					<button
						key={item.key}
						type={'button'}
						className={tab === item.key ? 'active' : ''}
						onClick={() => {
							setTab(item.key);
							setOpenId('');
						}}
					>
						{t(`admin.messages.tabs.${item.key}`)}
					</button>
				))}
			</span>

			<Box className={'inbox'}>
				{/* list */}
				<motion.section
					className={'admin-card inbox-list'}
					initial={{ opacity: 0, y: reduceMotion ? 0 : 24 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.7, ease: EASE, delay: 0.1 }}
				>
					{!loading && messages.length === 0 && <p className={'admin-empty'}>{t('admin.overview.noMessages')}</p>}
					<ul>
						{messages.map((message) => (
							<li key={message._id}>
								<button
									type={'button'}
									className={`inbox-item ${openId === message._id ? 'active' : ''} ${message.status === 'NEW' ? 'unread' : ''}`}
									onClick={() => setOpenId(message._id)}
								>
									<span className={'feed-avatar'}>{message.name.charAt(0).toUpperCase()}</span>
									<span className={'inbox-text'}>
										<span className={'inbox-top'}>
											<strong>{message.name}</strong>
											<small>{when(message.createdAt, locale)}</small>
										</span>
										<span className={'inbox-subject'}>{message.subject}</span>
										<span className={'inbox-preview'}>{message.message}</span>
									</span>
									<span className={`message-chip ${message.status.toLowerCase()}`}>
										{t(`admin.messages.status.${message.status}`)}
									</span>
								</button>
							</li>
						))}
					</ul>
				</motion.section>

				{/* the open message */}
				<motion.section
					className={'admin-card inbox-reader'}
					initial={{ opacity: 0, y: reduceMotion ? 0 : 24 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.7, ease: EASE, delay: 0.18 }}
				>
					<AnimatePresence mode={'wait'}>
						{open ? (
							<motion.div
								key={open._id}
								className={'reader-body'}
								initial={{ opacity: 0, x: reduceMotion ? 0 : 20 }}
								animate={{ opacity: 1, x: 0 }}
								exit={{ opacity: 0, x: reduceMotion ? 0 : -20 }}
								transition={{ duration: 0.35, ease: EASE }}
							>
								<button type={'button'} className={'admin-back reader-back'} onClick={() => setOpenId('')}>
									<LuArrowLeft />
									{t('admin.messages.back')}
								</button>
								<span className={'reader-head'}>
									<span className={'feed-avatar'}>{open.name.charAt(0).toUpperCase()}</span>
									<span>
										<strong>{open.name}</strong>
										<a href={`mailto:${open.email}`}>{open.email}</a>
									</span>
									{open.locale && <span className={'reader-lang'}>{open.locale}</span>}
								</span>
								<h2>{open.subject}</h2>
								<small className={'reader-date'}>{when(open.createdAt, locale)}</small>
								<p className={'reader-text'}>{open.message}</p>
								<span className={'reader-actions'}>
									<button type={'button'} className={'admin-primary'} onClick={reply}>
										<LuReply />
										{t('admin.messages.reply')}
									</button>
									{open.status !== 'REPLIED' && (
										<button type={'button'} className={'admin-secondary'} onClick={() => setStatus('REPLIED')}>
											<LuCheck />
											{t('admin.messages.markReplied')}
										</button>
									)}
									<button type={'button'} className={'admin-secondary'} onClick={() => setStatus('ARCHIVED')}>
										<LuArchive />
										{t('admin.messages.archive')}
									</button>
									<button type={'button'} className={'admin-secondary'} onClick={() => setStatus('SPAM')}>
										<LuShieldAlert />
										{t('admin.messages.spam')}
									</button>
									<button type={'button'} className={'admin-secondary danger'} onClick={remove}>
										<LuTrash2 />
										{t('admin.overview.delete')}
									</button>
								</span>
							</motion.div>
						) : (
							<motion.div
								key={'empty'}
								className={'reader-empty'}
								initial={{ opacity: 0 }}
								animate={{ opacity: 1 }}
								exit={{ opacity: 0 }}
							>
								{messages.length ? <LuMail /> : <LuInbox />}
								<p>{t('admin.messages.pick')}</p>
							</motion.div>
						)}
					</AnimatePresence>
				</motion.section>
			</Box>
		</Box>
	);
};

export default AdminMessages;
