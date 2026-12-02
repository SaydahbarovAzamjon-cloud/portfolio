import React from 'react';
import { NextPage } from 'next';
import { serverSideTranslations } from 'next-i18next/pages/serverSideTranslations';
import AdminLayout from '../../../libs/components/admin/AdminLayout';
import AdminArticleList from '../../../libs/components/admin/journal/AdminArticleList';

export const getStaticProps = async ({ locale }: { locale: string }) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'])),
	},
});

const AdminJournal: NextPage = () => (
	<AdminLayout page={'journal'}>
		<AdminArticleList />
	</AdminLayout>
);

export default AdminJournal;
