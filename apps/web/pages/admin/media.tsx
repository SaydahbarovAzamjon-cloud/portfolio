import React from 'react';
import { NextPage } from 'next';
import { serverSideTranslations } from 'next-i18next/pages/serverSideTranslations';
import AdminLayout from '../../libs/components/admin/AdminLayout';
import AdminMedia from '../../libs/components/admin/media/AdminMedia';

export const getStaticProps = async ({ locale }: { locale: string }) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'])),
	},
});

const AdminMediaPage: NextPage = () => (
	<AdminLayout page={'media'}>
		<AdminMedia />
	</AdminLayout>
);

export default AdminMediaPage;
