import React from 'react';
import { NextPage } from 'next';
import { serverSideTranslations } from 'next-i18next/pages/serverSideTranslations';
import AdminLayout from '../../libs/components/admin/AdminLayout';
import AdminEducation from '../../libs/components/admin/timeline/AdminEducation';

export const getStaticProps = async ({ locale }: { locale: string }) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'])),
	},
});

const AdminEducationPage: NextPage = () => (
	<AdminLayout page={'education'}>
		<AdminEducation />
	</AdminLayout>
);

export default AdminEducationPage;
