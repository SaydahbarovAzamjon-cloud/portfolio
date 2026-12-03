export type PublishStatus = 'DRAFT' | 'PENDING' | 'PUBLISHED' | 'FAILED' | 'CANCELLED';
export type LinkedInPostFormat = 'LINK' | 'CUSTOM';
export type PublishDestination = 'PORTFOLIO' | 'LINKEDIN' | 'BOTH';
export type PublishPlatform = 'PORTFOLIO' | 'LINKEDIN';

/** Is a LinkedIn account connected (the token itself never reaches the browser). */
export interface LinkedInConnection {
	configured: boolean;
	connected: boolean;
	expired: boolean;
	expiresSoon: boolean;
	name?: string | null;
	email?: string | null;
	picture?: string | null;
	expiresAt?: string | null;
	connectedAt?: string | null;
}

/** The LinkedIn version of one article and where it stands. */
export interface ArticleLinkedIn {
	articleId: string;
	format: LinkedInPostFormat;
	caption?: string | null;
	hashtags: string[];
	status: PublishStatus;
	postId?: string | null;
	postUrl?: string | null;
	publishedAt?: string | null;
	lastError?: string | null;
	attempts: number;
	lastAttemptAt?: string | null;
	preview: string;
	articleUrl: string;
}

export interface PublishLog {
	_id: string;
	articleId: string;
	articleTitle?: string | null;
	platform: PublishPlatform;
	status: PublishStatus;
	postId?: string | null;
	postUrl?: string | null;
	error?: string | null;
	createdAt: string;
}

export interface PlatformResult {
	platform: PublishPlatform;
	status: PublishStatus;
	error?: string | null;
	postUrl?: string | null;
}
