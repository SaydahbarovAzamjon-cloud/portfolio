import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useQuery, useReactiveVar } from '@apollo/client';
import { GET_ME } from '../../apollo/admin/query';
import { adminVar } from '../../apollo/store';
import { Admin } from '../types/auth/auth';

/**
 * The logged-in admin for an /admin page. Asks the API who the cookies belong to and sends
 * anyone who isn't signed in to the login page (coming back here afterwards).
 */
const useAdmin = (): { admin: Admin | null; checking: boolean } => {
	const router = useRouter();
	const stored = useReactiveVar(adminVar);

	/** APOLLO REQUESTS **/
	const { data, loading, error } = useQuery<{ me: Admin }>(GET_ME, { fetchPolicy: 'network-only' });
	const admin = data?.me ?? (stored._id ? stored : null);

	/** LIFECYCLES **/
	useEffect(() => {
		if (data?.me) adminVar(data.me);
	}, [data]);

	useEffect(() => {
		if (loading || !error) return;
		void router.replace({ pathname: '/admin/login', query: { next: router.asPath } });
	}, [loading, error, router]);

	return { admin: error ? null : admin, checking: loading && !admin };
};

export default useAdmin;
