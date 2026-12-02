import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { Box, Stack } from '@mui/material';
import { useApolloClient, useMutation, useQuery } from '@apollo/client';
import { motion, useReducedMotion } from 'motion/react';
import { IconType } from 'react-icons';
import {
	LuBell,
	LuBookOpen,
	LuBriefcaseBusiness,
	LuExternalLink,
	LuFolderKanban,
	LuGraduationCap,
	LuImage,
	LuLayoutDashboard,
	LuLogOut,
	LuMail,
	LuMessageSquare,
	LuSettings,
	LuSparkles,
	LuUser,
} from 'react-icons/lu';
import { LOGOUT } from '../../../apollo/admin/mutation';
import { GET_DASHBOARD } from '../../../apollo/admin/query';
import { adminVar } from '../../../apollo/store';
import useAdmin from '../../hooks/useAdmin';
import { Dashboard } from '../../types/admin/dashboard';
import portrait from '../../../public/img/home/about-portrait.webp';
import peaks from '../../../public/img/experience-hero-bg.webp';

const EASE = [0.22, 1, 0.36, 1] as const;

/** The sidebar menu; `ready: false` items are listed but not built yet. */
const MENU: { key: string; href: string; icon: IconType; ready: boolean }[] = [
	{ key: 'overview', href: '/admin', icon: LuLayoutDashboard, ready: true },
	{ key: 'journal', href: '/admin/journal', icon: LuBookOpen, ready: false },
	{ key: 'comments', href: '/admin/comments', icon: LuMessageSquare, ready: false },
	{ key: 'messages', href: '/admin/messages', icon: LuMail, ready: false },
	{ key: 'projects', href: '/admin/projects', icon: LuFolderKanban, ready: false },
	{ key: 'skills', href: '/admin/skills', icon: LuSparkles, ready: false },
	{ key: 'experience', href: '/admin/experience', icon: LuBriefcaseBusiness, ready: false },
	{ key: 'education', href: '/admin/education', icon: LuGraduationCap, ready: false },
	{ key: 'profile', href: '/admin/profile', icon: LuUser, ready: false },
	{ key: 'media', href: '/admin/media', icon: LuImage, ready: false },
	{ key: 'settings', href: '/admin/settings', icon: LuSettings, ready: false },
];

interface AdminLayoutProps {
	/** menu key of this page */
	page: string;
	children: React.ReactNode;
}

/** Sidebar + top bar around every signed-in admin page. Anyone not signed in is sent to the login. */
const AdminLayout = ({ page, children }: AdminLayoutProps) => {
	const { t } = useTranslation('common');
	const router = useRouter();
	const client = useApolloClient();
	const reduceMotion = useReducedMotion();
	const { admin, checking } = useAdmin();

	/** APOLLO REQUESTS **/
	// the bell counts what needs attention (cache shared with the overview)
	const { data } = useQuery<{ getDashboardByAdmin: Dashboard }>(GET_DASHBOARD, {
		variables: { input: { days: 30 } },
		skip: !admin,
		fetchPolicy: 'cache-first',
	});
	const [logout] = useMutation(LOGOUT);
	const todo = (data?.getDashboardByAdmin.newMessages ?? 0) + (data?.getDashboardByAdmin.pendingComments ?? 0);

	/** HANDLERS **/
	const signOut = async () => {
		try {
			await logout();
		} finally {
			adminVar({ _id: '', email: '', role: '' });
			await client.clearStore();
			await router.replace('/admin/login');
		}
	};

	const switchLanguage = (locale: string) => {
		void router.push(router.asPath, router.asPath, { locale });
	};

	const title = t(`admin.menu.${page}`);

	return (
		<>
			<Head>
				<title>{`${title} — ${t('admin.brand')}`}</title>
				<meta name={'robots'} content={'noindex, nofollow'} />
			</Head>
			{checking || !admin ? (
				<Stack className={'admin-pending'}>
					<span className={'admin-spinner'} />
				</Stack>
			) : (
				<Stack className={'admin-shell'}>
					<Box className={'admin-shell-peaks'} aria-hidden={'true'}>
						<Image src={peaks} alt={''} fill sizes={'100vw'} placeholder={'blur'} />
					</Box>

					{/* sidebar */}
					<motion.aside
						className={'admin-sidebar'}
						initial={{ opacity: 0, x: reduceMotion ? 0 : -30 }}
						animate={{ opacity: 1, x: 0 }}
						transition={{ duration: 0.7, ease: EASE }}
					>
						<Link href={'/admin'} className={'sidebar-brand'}>
							<strong>
								AZAMJON<b>.</b>
							</strong>
							<small>{t('admin.brand')}</small>
						</Link>
						<nav className={'sidebar-menu'}>
							{MENU.map((item) => {
								const Icon = item.icon;
								const active = item.key === page;
								if (!item.ready) {
									return (
										<span key={item.key} className={'menu-item soon'} title={t('admin.soon')}>
											<Icon />
											{t(`admin.menu.${item.key}`)}
											<small>{t('admin.soon')}</small>
										</span>
									);
								}
								return (
									<Link key={item.key} href={item.href} className={`menu-item ${active ? 'active' : ''}`}>
										{active && (
											<motion.span
												layoutId={'admin-menu-active'}
												className={'menu-active'}
												transition={{ duration: 0.4, ease: EASE }}
											/>
										)}
										<Icon />
										<span>{t(`admin.menu.${item.key}`)}</span>
									</Link>
								);
							})}
						</nav>
						<span className={'sidebar-user'}>
							<span className={'user-photo'}>
								<Image src={portrait} alt={''} fill sizes={'40px'} />
							</span>
							<span className={'user-text'}>
								<strong>Azamjon</strong>
								<small>{admin.email}</small>
							</span>
						</span>
						<button type={'button'} className={'sidebar-logout'} onClick={signOut}>
							<LuLogOut />
							{t('admin.logout')}
						</button>
					</motion.aside>

					{/* top bar + page */}
					<Box className={'admin-content'}>
						<motion.header
							className={'admin-topbar'}
							initial={{ opacity: 0, y: reduceMotion ? 0 : -16 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.6, ease: EASE, delay: 0.1 }}
						>
							<strong className={'topbar-title'}>{title}</strong>
							<span className={'topbar-actions'}>
								<a href={'/'} target={'_blank'} rel={'noreferrer'} className={'topbar-site'}>
									{t('admin.viewSite')}
									<LuExternalLink />
								</a>
								<span className={'topbar-bell'} title={t('admin.todo', { count: todo })}>
									<LuBell />
									{todo > 0 && <b>{todo > 99 ? '99+' : todo}</b>}
								</span>
								<span className={'topbar-lang'}>
									{['en', 'ko'].map((locale) => (
										<button
											key={locale}
											type={'button'}
											className={router.locale === locale ? 'active' : ''}
											onClick={() => switchLanguage(locale)}
										>
											{locale.toUpperCase()}
										</button>
									))}
								</span>
							</span>
						</motion.header>
						<main className={'admin-page'}>{children}</main>
					</Box>
				</Stack>
			)}
		</>
	);
};

export default AdminLayout;
