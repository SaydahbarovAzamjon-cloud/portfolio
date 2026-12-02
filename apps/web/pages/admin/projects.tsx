import React from 'react';
import { NextPage } from 'next';
import { serverSideTranslations } from 'next-i18next/pages/serverSideTranslations';
import AdminLayout from '../../libs/components/admin/AdminLayout';
import AdminProjects from '../../libs/components/admin/projects/AdminProjects';

export const getStaticProps = async ({ locale }: { locale: string }) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'])),
	},
});

const AdminProjectsPage: NextPage = () => (
	<AdminLayout page={'projects'}>
		<AdminProjects />
	</AdminLayout>
);

export default AdminProjectsPage;
