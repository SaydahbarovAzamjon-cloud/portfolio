import React, { useState } from 'react';
import { NextPage } from 'next';
import { Stack } from '@mui/material';
import { useQuery } from '@apollo/client';
import { serverSideTranslations } from 'next-i18next/pages/serverSideTranslations';
import withLayoutBasic from '../../libs/components/layout/LayoutBasic';
import JournalHero from '../../libs/components/journal/JournalHero';
import JournalTopics from '../../libs/components/journal/JournalTopics';
import JournalHighlights from '../../libs/components/journal/JournalHighlights';
import JournalArticles from '../../libs/components/journal/JournalArticles';
import { GET_ARTICLES, GET_JOURNAL_STATS } from '../../apollo/user/query';
import { ArticleCategory } from '../../libs/enums/article.enum';
import { Articles, JournalStats } from '../../libs/types/article/article';

export const getStaticProps = async ({ locale }: { locale: string }) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'])),
	},
});

const Journal: NextPage = () => {
	const [category, setCategory] = useState<ArticleCategory | null>(null);

	/** APOLLO REQUESTS **/
	const { data: statsData } = useQuery<{ getJournalStats: JournalStats }>(GET_JOURNAL_STATS, {
		fetchPolicy: 'cache-and-network',
	});
	const { data: featuredData } = useQuery<{ getArticles: Articles }>(GET_ARTICLES, {
		variables: { input: { featured: true, limit: 1 } },
		fetchPolicy: 'cache-and-network',
	});
	const { data: latestData } = useQuery<{ getArticles: Articles }>(GET_ARTICLES, {
		variables: { input: { limit: 4 } },
		fetchPolicy: 'cache-and-network',
	});
	const stats = statsData?.getJournalStats;
	const recent = latestData?.getArticles.list ?? [];
	// the article marked featured, or simply the newest one
	const featured = featuredData?.getArticles.list[0] ?? recent[0];
	const latest = recent.filter((article) => article._id !== featured?._id).slice(0, 3);

	/** HANDLERS **/
	const openList = (next: ArticleCategory | null) => {
		setCategory(next);
		(document.getElementById('all-articles') ?? document.querySelector('.journal-highlights'))?.scrollIntoView({
			behavior: 'smooth',
			block: 'start',
		});
	};

	return (
		<Stack className={'journal-page'}>
			<JournalHero stats={stats} onCategory={openList} />
			<JournalTopics stats={stats} onCategory={openList} />
			<JournalHighlights featured={featured} latest={latest} onViewAll={() => openList(null)} />
			<JournalArticles stats={stats} category={category} onCategory={setCategory} />
		</Stack>
	);
};

export default withLayoutBasic(Journal);
