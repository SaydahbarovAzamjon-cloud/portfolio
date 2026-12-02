import React from 'react';
import { NextPage } from 'next';
import { serverSideTranslations } from 'next-i18next/pages/serverSideTranslations';
import AdminLayout from '../../libs/components/admin/AdminLayout';
import AdminComments from '../../libs/components/admin/comments/AdminComments';

export const getStaticProps = async ({ locale }: { locale: string }) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'])),
	},
});

const AdminCommentsPage: NextPage = () => (
	<AdminLayout page={'comments'}>
		<AdminComments />
	</AdminLayout>
);

export default AdminCommentsPage;
