import React from 'react';
import { NextPage } from 'next';
import { serverSideTranslations } from 'next-i18next/pages/serverSideTranslations';
import AdminLayout from '../../libs/components/admin/AdminLayout';
import AdminSkills from '../../libs/components/admin/skills/AdminSkills';

export const getStaticProps = async ({ locale }: { locale: string }) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'])),
	},
});

const AdminSkillsPage: NextPage = () => (
	<AdminLayout page={'skills'}>
		<AdminSkills />
	</AdminLayout>
);

export default AdminSkillsPage;
