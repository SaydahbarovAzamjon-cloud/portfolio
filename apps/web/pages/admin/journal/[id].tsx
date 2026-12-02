import React from 'react';
import { GetStaticPaths, NextPage } from 'next';
import { serverSideTranslations } from 'next-i18next/pages/serverSideTranslations';
import AdminLayout from '../../../libs/components/admin/AdminLayout';
import AdminArticleEditor from '../../../libs/components/admin/journal/AdminArticleEditor';

/** The article is loaded in the browser (admin only), so the page is built on first visit. */
export const getStaticPaths: GetStaticPaths = async () => ({ paths: [], fallback: 'blocking' });

export const getStaticProps = async ({ locale, params }: { locale: string; params: { id: string } }) => ({
	props: {
		id: params.id,
		...(await serverSideTranslations(locale, ['common'])),
	},
});

const AdminEditArticle: NextPage<{ id: string }> = ({ id }) => (
	<AdminLayout page={'journal'}>
		<AdminArticleEditor key={id} articleId={id} />
	</AdminLayout>
);

export default AdminEditArticle;
