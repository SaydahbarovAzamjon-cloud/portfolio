import React from 'react';
import { NextPage } from 'next';
import { serverSideTranslations } from 'next-i18next/pages/serverSideTranslations';
import AdminLayout from '../../libs/components/admin/AdminLayout';
import AdminSettings from '../../libs/components/admin/settings/AdminSettings';

export const getStaticProps = async ({ locale }: { locale: string }) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'])),
	},
});

const AdminSettingsPage: NextPage = () => (
	<AdminLayout page={'settings'}>
		<AdminSettings />
	</AdminLayout>
);

export default AdminSettingsPage;
