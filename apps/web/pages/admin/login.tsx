import React from 'react';
import { NextPage } from 'next';
import Head from 'next/head';
import { useTranslation } from 'next-i18next/pages';
import { serverSideTranslations } from 'next-i18next/pages/serverSideTranslations';
import AdminLogin from '../../libs/components/admin/AdminLogin';

export const getStaticProps = async ({ locale }: { locale: string }) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'])),
	},
});

const AdminLoginPage: NextPage = () => {
	const { t } = useTranslation('common');
	return (
		<>
			<Head>
				<title>{`${t('admin.login.pageTitle')} — ${t('admin.brand')}`}</title>
				{/* never in search results */}
				<meta name={'robots'} content={'noindex, nofollow'} />
			</Head>
			<AdminLogin />
		</>
	);
};

export default AdminLoginPage;
