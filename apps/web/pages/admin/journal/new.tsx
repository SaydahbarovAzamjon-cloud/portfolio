import React from 'react';
import { NextPage } from 'next';
import { serverSideTranslations } from 'next-i18next/pages/serverSideTranslations';
import AdminLayout from '../../../libs/components/admin/AdminLayout';
import AdminArticleEditor from '../../../libs/components/admin/journal/AdminArticleEditor';

export const getStaticProps = async ({ locale }: { locale: string }) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'])),
	},
});

const AdminNewArticle: NextPage = () => (
	<AdminLayout page={'journal'}>
		<AdminArticleEditor />
	</AdminLayout>
);

export default AdminNewArticle;
