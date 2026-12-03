import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { useQuery } from '@apollo/client';
import { LuExternalLink, LuGlobe } from 'react-icons/lu';
import { GET_PUBLISHING_HISTORY } from '../../../../apollo/admin/query';
import { PublishLog, PublishStatus } from '../../../types/admin/linkedin';
import { LinkedInMark } from './LinkedInConnectionCard';

/** A small coloured label for a publishing state. */
export const PublishStatusBadge = ({ status }: { status: PublishStatus }) => {
	const { t } = useTranslation('common');
	return <span className={`publish-badge ${status.toLowerCase()}`}>{t(`admin.publish.status.${status}`)}</span>;
};

/** Every publishing attempt, newest first: for one article, or all of them. */
const PublishingHistory = ({ articleId, limit = 20 }: { articleId?: string; limit?: number }) => {
	const { t } = useTranslation('common');
	const { locale } = useRouter();
	const { data, loading } = useQuery<{ getPublishingHistory: PublishLog[] }>(GET_PUBLISHING_HISTORY, {
		variables: { articleId, limit },
		fetchPolicy: 'cache-and-network',
	});
	const rows = data?.getPublishingHistory ?? [];

	if (!loading && !rows.length) return <p className={'publish-history-empty'}>{t('admin.publish.noHistory')}</p>;

	return (
		<ul className={'publish-history'}>
			{rows.map((row) => (
				<li key={row._id}>
					<span className={`platform ${row.platform.toLowerCase()}`}>
						{row.platform === 'LINKEDIN' ? <LinkedInMark /> : <LuGlobe />}
					</span>
					<span className={'what'}>
						{!articleId && (
							<Link href={`/admin/journal/${row.articleId}`} className={'title'}>
								{row.articleTitle ?? row.articleId}
							</Link>
						)}
						<span className={'line'}>
							<PublishStatusBadge status={row.status} />
							<time>
								{new Date(row.createdAt).toLocaleString(locale === 'ko' ? 'ko-KR' : 'en-GB', {
									dateStyle: 'medium',
									timeStyle: 'short',
								})}
							</time>
						</span>
						{row.error && <small className={'error'}>{row.error}</small>}
					</span>
					{row.postUrl && (
						<a href={row.postUrl} target={'_blank'} rel={'noreferrer'} aria-label={t('admin.publish.open')}>
							<LuExternalLink />
						</a>
					)}
				</li>
			))}
		</ul>
	);
};

export default PublishingHistory;
