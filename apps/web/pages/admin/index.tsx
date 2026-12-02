import React from 'react';
import { NextPage } from 'next';
import { serverSideTranslations } from 'next-i18next/pages/serverSideTranslations';
import AdminLayout from '../../libs/components/admin/AdminLayout';
import AdminOverview from '../../libs/components/admin/overview/AdminOverview';

export const getStaticProps = async ({ locale }: { locale: string }) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'])),
	},
});

/** Admin home: the overview. Only signed-in admins see it. */
const AdminHome: NextPage = () => (
	<AdminLayout page={'overview'}>
		<AdminOverview />
	</AdminLayout>
);

export default AdminHome;
