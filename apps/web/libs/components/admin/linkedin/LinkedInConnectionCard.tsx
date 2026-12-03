import React, { useState } from 'react';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { useMutation, useQuery } from '@apollo/client';
import { LuCircleAlert, LuLink2, LuLoaderCircle, LuUnlink2 } from 'react-icons/lu';
import { GET_LINKEDIN_CONNECTION } from '../../../../apollo/admin/query';
import { DISCONNECT_LINKEDIN } from '../../../../apollo/admin/mutation';
import { refreshSession } from '../../../../apollo/client';
import { REACT_APP_API_URL } from '../../../config';
import { LinkedInConnection } from '../../../types/admin/linkedin';

/** The LinkedIn "in" mark. */
export const LinkedInMark = () => (
	<svg viewBox={'0 0 24 24'} className={'linkedin-mark'} aria-hidden={'true'}>
		<path
			fill={'currentColor'}
			d={
				'M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z'
			}
		/>
	</svg>
);

/** Shared by the connection card and the publishing panel. */
export const useLinkedInConnection = () => {
	const { data, loading, refetch } = useQuery<{ getLinkedInConnection: LinkedInConnection }>(GET_LINKEDIN_CONNECTION, {
		fetchPolicy: 'cache-and-network',
	});
	return { connection: data?.getLinkedInConnection, loading, refetch };
};

/** Off to LinkedIn's consent page (through the API, which keeps the token). */
export const connectLinkedIn = async () => {
	// the API checks the admin cookie on that redirect: make sure it is fresh
	await refreshSession();
	// the API (another origin), not a Next.js page
	// eslint-disable-next-line @next/next/no-location-assign-relative-destination
	window.location.href = `${REACT_APP_API_URL}/linkedin/connect`;
};

/** LinkedIn account: connected as who, until when; connect, reconnect, disconnect. */
const LinkedInConnectionCard = ({ compact = false }: { compact?: boolean }) => {
	const { t } = useTranslation('common');
	const { locale } = useRouter();
	const { connection, loading, refetch } = useLinkedInConnection();
	const [going, setGoing] = useState<boolean>(false);
	const [confirm, setConfirm] = useState<boolean>(false);
	const [disconnect, { loading: disconnecting }] = useMutation(DISCONNECT_LINKEDIN);

	const date = (value?: string | null) =>
		value ? new Date(value).toLocaleDateString(locale === 'ko' ? 'ko-KR' : 'en-GB', { dateStyle: 'medium' }) : '';

	const go = async () => {
		setGoing(true);
		await connectLinkedIn();
	};
	const drop = async () => {
		await disconnect();
		setConfirm(false);
		await refetch();
	};

	if (loading && !connection) {
		return (
			<span className={`linkedin-connection ${compact ? 'compact' : ''}`}>
				<LuLoaderCircle className={'spin'} />
			</span>
		);
	}

	const state = !connection?.configured
		? 'off'
		: !connection.connected
			? 'none'
			: connection.expired
				? 'expired'
				: connection.expiresSoon
					? 'soon'
					: 'ok';

	return (
		<span className={`linkedin-connection ${compact ? 'compact' : ''} state-${state}`}>
			<span className={'who'}>
				{connection?.picture ? (
					// eslint-disable-next-line @next/next/no-img-element
					<img src={connection.picture} alt={''} referrerPolicy={'no-referrer'} />
				) : (
					<LinkedInMark />
				)}
				<span>
					<strong>
						{state === 'off'
							? t('admin.publish.notConfigured')
							: connection?.connected
								? connection.name
								: t('admin.publish.notConnected')}
					</strong>
					<small>
						{state === 'off' && t('admin.publish.notConfiguredText')}
						{state === 'none' && t('admin.publish.notConnectedText')}
						{state === 'ok' && t('admin.publish.connectedUntil', { date: date(connection?.expiresAt) })}
						{state === 'soon' && t('admin.publish.expiresSoon', { date: date(connection?.expiresAt) })}
						{state === 'expired' && t('admin.publish.expired')}
					</small>
				</span>
			</span>

			{(state === 'soon' || state === 'expired') && !compact && (
				<span className={'warn'}>
					<LuCircleAlert />
					{t('admin.publish.reconnectHint')}
				</span>
			)}

			{state !== 'off' && (
				<span className={'actions'}>
					{state === 'none' || state === 'expired' || state === 'soon' ? (
						<button type={'button'} className={'admin-primary linkedin-button'} onClick={go} disabled={going}>
							{going ? <LuLoaderCircle className={'spin'} /> : <LuLink2 />}
							{t(state === 'none' ? 'admin.publish.connect' : 'admin.publish.reconnect')}
						</button>
					) : null}
					{connection?.connected && !compact && (
						<>
							{confirm ? (
								<>
									<button type={'button'} className={'admin-danger'} onClick={drop} disabled={disconnecting}>
										{disconnecting ? <LuLoaderCircle className={'spin'} /> : <LuUnlink2 />}
										{t('admin.publish.disconnectYes')}
									</button>
									<button type={'button'} className={'admin-secondary'} onClick={() => setConfirm(false)}>
										{t('admin.publish.cancel')}
									</button>
								</>
							) : (
								<button type={'button'} className={'admin-secondary'} onClick={() => setConfirm(true)}>
									<LuUnlink2 />
									{t('admin.publish.disconnect')}
								</button>
							)}
						</>
					)}
				</span>
			)}
		</span>
	);
};

export default LinkedInConnectionCard;
