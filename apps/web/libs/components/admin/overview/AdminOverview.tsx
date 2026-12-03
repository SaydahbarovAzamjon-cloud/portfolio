import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { Box } from '@mui/material';
import { useMutation, useQuery } from '@apollo/client';
import { motion } from 'motion/react';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import { IconType } from 'react-icons';
import {
	LuChartLine,
	LuEye,
	LuEyeOff,
	LuMail,
	LuMessageSquare,
	LuMousePointerClick,
	LuTrash2,
	LuUsers,
} from 'react-icons/lu';
import { GET_COMMENTS_BY_ADMIN, GET_CONTACT_MESSAGES, GET_DASHBOARD } from '../../../../apollo/admin/query';
import { REMOVE_COMMENT, UPDATE_COMMENT_STATUS } from '../../../../apollo/admin/mutation';
import { AdminComments, ContactMessages, Dashboard } from '../../../types/admin/dashboard';
import { compactNumber, localize } from '../../../utils';
import CountUp from '../../common/CountUp';
import VisitsChart from './VisitsChart';

const EASE = [0.22, 1, 0.36, 1] as const;
const PERIODS = [7, 30, 90];

/** "Good morning / afternoon / evening" by the admin's own clock. */
const greetingKey = (): string => {
	const hour = new Date().getHours();
	if (hour < 12) return 'morning';
	if (hour < 18) return 'afternoon';
	return 'evening';
};

/** "3 min ago" style time. */
const timeAgo = (date: string, locale: string | undefined): string => {
	const seconds = Math.round((new Date(date).getTime() - Date.now()) / 1000);
	const format = new Intl.RelativeTimeFormat(locale === 'ko' ? 'ko' : 'en', { numeric: 'auto' });
	const steps: [Intl.RelativeTimeFormatUnit, number][] = [
		['day', 86400],
		['hour', 3600],
		['minute', 60],
	];
	for (const [unit, size] of steps) {
		if (Math.abs(seconds) >= size) return format.format(Math.round(seconds / size), unit);
	}
	return format.format(0, 'second');
};

const AdminOverview = () => {
	const { t } = useTranslation('common');
	const { locale } = useRouter();
	const reduceMotion = useReducedMotion();
	const [days, setDays] = useState<number>(30);

	/** APOLLO REQUESTS **/
	const { data, loading } = useQuery<{ getDashboardByAdmin: Dashboard }>(GET_DASHBOARD, {
		variables: { input: { days } },
		fetchPolicy: 'cache-and-network',
	});
	const { data: messagesData } = useQuery<{ getContactMessagesByAdmin: ContactMessages }>(GET_CONTACT_MESSAGES, {
		variables: { input: { limit: 4 } },
		fetchPolicy: 'cache-and-network',
	});
	const { data: commentsData, refetch: refetchComments } = useQuery<{ getCommentsByAdmin: AdminComments }>(
		GET_COMMENTS_BY_ADMIN,
		{ variables: { input: { limit: 4 } }, fetchPolicy: 'cache-and-network' },
	);
	const [updateStatus] = useMutation(UPDATE_COMMENT_STATUS);
	const [removeComment] = useMutation(REMOVE_COMMENT);

	const dashboard = data?.getDashboardByAdmin;
	const messages = messagesData?.getContactMessagesByAdmin.list ?? [];
	const comments = commentsData?.getCommentsByAdmin.list ?? [];
	const topPages = dashboard?.topPages.slice(0, 6) ?? [];
	const topMax = Math.max(...topPages.map((item) => item.count), 1);
	const pagesTotal = topPages.reduce((sum, item) => sum + item.count, 0) || 1;

	const kpis: { key: string; icon: IconType; value: number; note?: string }[] = [
		{
			key: 'visitors',
			icon: LuUsers,
			value: dashboard?.visitors ?? 0,
			note: t('admin.overview.newNote', { count: dashboard?.newVisitors ?? 0 }),
		},
		{ key: 'pageViews', icon: LuEye, value: dashboard?.pageViews ?? 0 },
		{ key: 'visits', icon: LuMousePointerClick, value: dashboard?.visits ?? 0 },
		{ key: 'messages', icon: LuMail, value: dashboard?.newMessages ?? 0, note: t('admin.overview.unread') },
	];

	/** HANDLERS **/
	const toggleComment = async (id: string, visible: boolean) => {
		await updateStatus({ variables: { input: { _id: id, status: visible ? 'REJECTED' : 'APPROVED' } } });
		void refetchComments();
	};
	const deleteComment = async (id: string) => {
		if (!window.confirm(t('admin.overview.confirmDelete'))) return;
		await removeComment({ variables: { commentId: id } });
		void refetchComments();
	};

	const rise = (index: number) => ({
		initial: { opacity: 0, y: reduceMotion ? 0 : 24 },
		animate: { opacity: 1, y: 0 },
		transition: { duration: 0.7, ease: EASE, delay: 0.1 + index * 0.08 },
	});

	return (
		<Box className={'admin-overview'}>
			<motion.div className={'overview-head'} {...rise(0)}>
				<span>
					<h1>
						{t(`admin.overview.greeting.${greetingKey()}`)}, <span className={'accent'}>Azamjon</span>
					</h1>
					<p>{t('admin.overview.subtitle')}</p>
				</span>
				<span className={'period-switch'} role={'group'} aria-label={t('admin.overview.period')}>
					{PERIODS.map((value) => (
						<button
							key={value}
							type={'button'}
							className={days === value ? 'active' : ''}
							onClick={() => setDays(value)}
						>
							{t('admin.overview.days', { count: value })}
						</button>
					))}
				</span>
			</motion.div>

			{/* KPI tiles */}
			<Box className={'kpi-row'}>
				{kpis.map((kpi, index) => {
					const Icon = kpi.icon;
					return (
						<motion.div key={kpi.key} className={'kpi-card'} {...rise(index + 1)}>
							<span className={'kpi-icon'}>
								<Icon />
							</span>
							<span className={'kpi-text'}>
								<small>{t(`admin.overview.kpi.${kpi.key}`, { count: days })}</small>
								<strong>{loading && !dashboard ? '…' : <CountUp value={kpi.value} />}</strong>
								{kpi.note && <em>{kpi.note}</em>}
							</span>
						</motion.div>
					);
				})}
			</Box>

			{/* chart + top pages */}
			<Box className={'overview-row wide'}>
				<motion.section className={'admin-card'} {...rise(5)}>
					<h2>
						<LuChartLine />
						{t('admin.overview.visitsTitle', { count: days })}
					</h2>
					{dashboard?.daily.length ? (
						<VisitsChart points={dashboard.daily} />
					) : (
						<p className={'admin-empty'}>{t('admin.overview.noData')}</p>
					)}
				</motion.section>
				<motion.section className={'admin-card'} {...rise(6)}>
					<h2>
						<LuEye />
						{t('admin.overview.topPages')}
					</h2>
					{topPages.length === 0 && <p className={'admin-empty'}>{t('admin.overview.noData')}</p>}
					<ul className={'bar-list'}>
						{topPages.map((item, index) => (
							<li key={item.label}>
								<span className={'bar-label'}>
									<code>{item.label}</code>
									<b>
										{compactNumber(item.count)} · {Math.round((item.count / pagesTotal) * 100)}%
									</b>
								</span>
								<span className={'bar-track'}>
									<motion.i
										initial={{ width: reduceMotion ? `${(item.count / topMax) * 100}%` : 0 }}
										animate={{ width: `${(item.count / topMax) * 100}%` }}
										transition={{ duration: 0.9, ease: EASE, delay: 0.4 + index * 0.06 }}
									/>
								</span>
							</li>
						))}
					</ul>
				</motion.section>
			</Box>

			{/* latest messages + recent comments */}
			<Box className={'overview-row'}>
				<motion.section className={'admin-card'} {...rise(7)}>
					<h2>
						<LuMail />
						{t('admin.overview.latestMessages')}
					</h2>
					{messages.length === 0 && <p className={'admin-empty'}>{t('admin.overview.noMessages')}</p>}
					<ul className={'feed-list'}>
						{messages.map((message) => (
							<li key={message._id} className={message.status === 'NEW' ? 'unread' : ''}>
								<span className={'feed-avatar'}>{message.name.charAt(0).toUpperCase()}</span>
								<span className={'feed-body'}>
									<strong>{message.name}</strong>
									<span>{message.subject}</span>
								</span>
								<small>{timeAgo(message.createdAt, locale)}</small>
							</li>
						))}
					</ul>
				</motion.section>
				<motion.section className={'admin-card'} {...rise(8)}>
					<h2>
						<LuMessageSquare />
						{t('admin.overview.recentComments')}
					</h2>
					{comments.length === 0 && <p className={'admin-empty'}>{t('admin.overview.noComments')}</p>}
					<ul className={'feed-list'}>
						{comments.map((comment) => {
							const visible = comment.status === 'APPROVED';
							return (
								<li key={comment._id} className={visible ? '' : 'hidden-item'}>
									<span className={'feed-avatar'}>{comment.authorName.charAt(0).toUpperCase()}</span>
									<span className={'feed-body'}>
										<strong>
											{comment.authorName}
											{!visible && <em>{t('admin.overview.hidden')}</em>}
										</strong>
										<span>{comment.content}</span>
										{comment.article && (
											<Link href={`/journal/${comment.article.slug}`} target={'_blank'} className={'feed-link'}>
												{localize(comment.article.title, locale)}
											</Link>
										)}
									</span>
									<span className={'feed-actions'}>
										<button
											type={'button'}
											onClick={() => toggleComment(comment._id, visible)}
											title={t(visible ? 'admin.overview.hide' : 'admin.overview.show')}
											aria-label={t(visible ? 'admin.overview.hide' : 'admin.overview.show')}
										>
											{visible ? <LuEyeOff /> : <LuEye />}
										</button>
										<button
											type={'button'}
											className={'danger'}
											onClick={() => deleteComment(comment._id)}
											title={t('admin.overview.delete')}
											aria-label={t('admin.overview.delete')}
										>
											<LuTrash2 />
										</button>
									</span>
								</li>
							);
						})}
					</ul>
				</motion.section>
			</Box>
		</Box>
	);
};

export default AdminOverview;
