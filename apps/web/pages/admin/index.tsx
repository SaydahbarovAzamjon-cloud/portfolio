import React from 'react';
import { NextPage } from 'next';
import Head from 'next/head';
import { useTranslation } from 'next-i18next/pages';
import { serverSideTranslations } from 'next-i18next/pages/serverSideTranslations';
import { Stack } from '@mui/material';
import useAdmin from '../../libs/hooks/useAdmin';

export const getStaticProps = async ({ locale }: { locale: string }) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'])),
	},
});

/** Admin home. Only signed-in admins see it; the Overview screen is built next. */
const AdminHome: NextPage = () => {
	const { t } = useTranslation('common');
	const { admin, checking } = useAdmin();

	return (
		<>
			<Head>
				<title>{t('admin.brand')}</title>
				<meta name={'robots'} content={'noindex, nofollow'} />
			</Head>
			<Stack className={'admin-pending'}>
				{checking || !admin ? (
					<span className={'admin-spinner'} />
				) : (
					<p>{t('admin.signedIn', { email: admin.email })}</p>
				)}
			</Stack>
		</>
	);
};

export default AdminHome;
