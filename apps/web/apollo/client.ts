import { useMemo } from 'react';
import { ApolloClient, ApolloLink, HttpLink, InMemoryCache, NormalizedCacheObject, Observable } from '@apollo/client';
import { onError } from '@apollo/client/link/error';

let apolloClient: ApolloClient<NormalizedCacheObject> | undefined;

const GRAPHQL_URL = process.env.REACT_APP_API_GRAPHQL_URL ?? 'http://localhost:4000/graphql';

/** Auth tokens live in httpOnly cookies set by the API, so every request sends cookies. */
function createIsomorphicLink() {
	return new HttpLink({ uri: GRAPHQL_URL, credentials: 'include' });
}

/** Sends an admin whose session is over to the login page (coming back here afterwards). */
export const goToLogin = () => {
	if (typeof window === 'undefined') return;
	const { pathname, search } = window.location;
	if (!pathname.startsWith('/admin') || pathname.startsWith('/admin/login')) return;
	window.location.replace(`/admin/login?next=${encodeURIComponent(pathname + search)}`);
};

/** One refresh at a time: the access token cookie is renewed with the refresh token cookie. */
let refreshing: Promise<boolean> | null = null;
export const refreshSession = (): Promise<boolean> => {
	refreshing ??= fetch(GRAPHQL_URL, {
		method: 'POST',
		credentials: 'include',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({
			operationName: 'RefreshToken',
			query: 'mutation RefreshToken { refreshToken { message } }',
		}),
	})
		.then((response) => response.json())
		.then((result) => !!result?.data?.refreshToken)
		.catch(() => false)
		.finally(() => {
			refreshing = null;
		});
	return refreshing;
};

/** An expired token: refresh once and retry; if the session is over too, go to the login page. */
const authLink = onError(({ graphQLErrors, operation, forward }) => {
	const expired = graphQLErrors?.some((error) => error.extensions?.code === 'UNAUTHENTICATED');
	if (!expired || typeof window === 'undefined' || operation.operationName === 'Login') return;
	if (operation.getContext().retried) {
		goToLogin();
		return;
	}
	return new Observable((observer) => {
		refreshSession().then((ok) => {
			if (!ok) {
				goToLogin();
				observer.error(new Error('Session expired'));
				return;
			}
			operation.setContext({ retried: true });
			forward(operation).subscribe(observer);
		});
	});
});

function createApolloClient() {
	return new ApolloClient({
		ssrMode: typeof window === 'undefined',
		link: ApolloLink.from([authLink, createIsomorphicLink()]),
		cache: new InMemoryCache(),
	});
}

export function initializeApollo(initialState: NormalizedCacheObject | null = null) {
	const _apolloClient = apolloClient ?? createApolloClient();
	if (initialState) _apolloClient.cache.restore(initialState);
	if (typeof window === 'undefined') return _apolloClient;
	if (!apolloClient) apolloClient = _apolloClient;

	return _apolloClient;
}

export function useApollo(initialState: NormalizedCacheObject | null) {
	return useMemo(() => initializeApollo(initialState), [initialState]);
}
