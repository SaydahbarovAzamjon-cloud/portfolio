import React from 'react';
import { NextPage } from 'next';
import { serverSideTranslations } from 'next-i18next/pages/serverSideTranslations';
import AdminLayout from '../../libs/components/admin/AdminLayout';
import AdminProfile from '../../libs/components/admin/profile/AdminProfile';

export const getStaticProps = async ({ locale }: { locale: string }) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'])),
	},
});

const AdminProfilePage: NextPage = () => (
	<AdminLayout page={'profile'}>
		<AdminProfile />
	</AdminLayout>
);

export default AdminProfilePage;
