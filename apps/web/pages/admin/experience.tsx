import React from 'react';
import { NextPage } from 'next';
import { serverSideTranslations } from 'next-i18next/pages/serverSideTranslations';
import AdminLayout from '../../libs/components/admin/AdminLayout';
import AdminExperience from '../../libs/components/admin/timeline/AdminExperience';

export const getStaticProps = async ({ locale }: { locale: string }) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'])),
	},
});

const AdminExperiencePage: NextPage = () => (
	<AdminLayout page={'experience'}>
		<AdminExperience />
	</AdminLayout>
);

export default AdminExperiencePage;
