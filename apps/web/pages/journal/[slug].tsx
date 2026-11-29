import React from 'react';
import { GetStaticPaths, NextPage } from 'next';
import { serverSideTranslations } from 'next-i18next/pages/serverSideTranslations';
import withLayoutBasic from '../../libs/components/layout/LayoutBasic';
import ArticleView from '../../libs/components/journal/ArticleView';

/** Articles are loaded in the browser (that is what counts a view), so pages are built on first visit. */
export const getStaticPaths: GetStaticPaths = async () => ({ paths: [], fallback: 'blocking' });

export const getStaticProps = async ({ locale, params }: { locale: string; params: { slug: string } }) => ({
	props: {
		slug: params.slug,
		...(await serverSideTranslations(locale, ['common'])),
	},
});

const JournalArticle: NextPage<{ slug: string }> = ({ slug }) => {
	// key: a new article starts with a fresh page state (like, comment form)
	return <ArticleView key={slug} slug={slug} />;
};

export default withLayoutBasic(JournalArticle);
