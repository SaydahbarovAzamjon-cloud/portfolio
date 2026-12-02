import React from 'react';
import { NextPage } from 'next';
import { serverSideTranslations } from 'next-i18next/pages/serverSideTranslations';
import AdminLayout from '../../libs/components/admin/AdminLayout';
import AdminMessages from '../../libs/components/admin/messages/AdminMessages';

export const getStaticProps = async ({ locale }: { locale: string }) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'])),
	},
});

const AdminMessagesPage: NextPage = () => (
	<AdminLayout page={'messages'}>
		<AdminMessages />
	</AdminLayout>
);

export default AdminMessagesPage;
