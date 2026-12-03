import React from 'react';
import Head from 'next/head';
import { GetStaticPaths, NextPage } from 'next';
import { serverSideTranslations } from 'next-i18next/pages/serverSideTranslations';
import withLayoutBasic from '../../libs/components/layout/LayoutBasic';
import ArticleView from '../../libs/components/journal/ArticleView';
import { REACT_APP_API_URL } from '../../libs/config';
import { mediaSrc } from '../../libs/utils';

/** What link previews (LinkedIn, Slack, search engines) need; read on the server, no view counted. */
interface ArticleMeta {
	slug: string;
	title: { en: string; ko?: string | null };
	excerpt: { en: string; ko?: string | null };
	cover?: { url: string } | null;
	tags: string[];
	publishedAt?: string | null;
	updatedAt: string;
}

const META_QUERY = `query GetArticleMeta($slug: String!) {
	getArticleMeta(slug: $slug) { slug title { en ko } excerpt { en ko } cover { url } tags publishedAt updatedAt }
}`;

/** The public site address: canonical and og:url use it (production: https://azamjon.io). */
const SITE_URL = (process.env.SITE_URL || 'https://azamjon.io').replace(/\/$/, '');

const fetchMeta = async (slug: string): Promise<ArticleMeta | null> => {
	try {
		const res = await fetch(process.env.REACT_APP_API_GRAPHQL_URL || `${REACT_APP_API_URL}/graphql`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ query: META_QUERY, variables: { slug } }),
			signal: AbortSignal.timeout(8000),
		});
		const json = (await res.json()) as { data?: { getArticleMeta?: ArticleMeta } };
		return json.data?.getArticleMeta ?? null;
	} catch {
		// the page still works: the article itself loads in the browser
		return null;
	}
};

/** Articles are loaded in the browser (that is what counts a view), so pages are built on first visit. */
export const getStaticPaths: GetStaticPaths = async () => ({ paths: [], fallback: 'blocking' });

export const getStaticProps = async ({ locale, params }: { locale: string; params: { slug: string } }) => ({
	props: {
		slug: params.slug,
		locale,
		meta: await fetchMeta(params.slug),
		...(await serverSideTranslations(locale, ['common'])),
	},
	// edits reach link previews within 5 minutes
	revalidate: 300,
});

const JournalArticle: NextPage<{ slug: string; locale: string; meta: ArticleMeta | null }> = ({
	slug,
	locale,
	meta,
}) => {
	const pick = (text: { en: string; ko?: string | null }) => (locale === 'ko' && text.ko) || text.en;
	const url = `${SITE_URL}${locale === 'ko' ? '/ko' : ''}/journal/${slug}`;
	const image = meta?.cover?.url ? mediaSrc(meta.cover.url) : `${SITE_URL}/img/home/hero-portrait.webp`;

	return (
		<>
			{meta && (
				<Head>
					<title>{`${pick(meta.title)} — Azamjon`}</title>
					<meta name={'description'} content={pick(meta.excerpt)} />
					<link rel={'canonical'} href={url} />
					<meta property={'og:type'} content={'article'} />
					<meta property={'og:site_name'} content={'Azamjon'} />
					<meta property={'og:title'} content={pick(meta.title)} />
					<meta property={'og:description'} content={pick(meta.excerpt)} />
					<meta property={'og:url'} content={url} />
					<meta property={'og:image'} content={image} />
					<meta property={'og:locale'} content={locale === 'ko' ? 'ko_KR' : 'en_US'} />
					{meta.publishedAt && <meta property={'article:published_time'} content={meta.publishedAt} />}
					<meta property={'article:modified_time'} content={meta.updatedAt} />
					{meta.tags.map((tag) => (
						<meta key={tag} property={'article:tag'} content={tag} />
					))}
					<meta name={'twitter:card'} content={'summary_large_image'} />
					<meta name={'twitter:title'} content={pick(meta.title)} />
					<meta name={'twitter:description'} content={pick(meta.excerpt)} />
					<meta name={'twitter:image'} content={image} />
				</Head>
			)}
			{/* key: a new article starts with a fresh page state (like, comment form) */}
			<ArticleView key={slug} slug={slug} />
		</>
	);
};

export default withLayoutBasic(JournalArticle);
