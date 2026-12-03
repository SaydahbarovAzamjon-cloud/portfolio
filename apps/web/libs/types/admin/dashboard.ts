import { LocalizedText, TotalCounter } from '../common';

export interface DailyPoint {
	/** "2026-11-22" (Asia/Seoul) */
	date: string;
	visitors: number;
	pageViews: number;
}

export interface CountItem {
	label: string;
	count: number;
}

/** Everything the overview shows for the chosen period. */
export interface Dashboard {
	days: number;
	visitors: number;
	newVisitors: number;
	visits: number;
	pageViews: number;
	totalVisitors: number;
	newMessages: number;
	pendingComments: number;
	daily: DailyPoint[];
	topPages: CountItem[];
	sources: CountItem[];
}

export type ContactMessageStatus = 'NEW' | 'READ' | 'REPLIED' | 'ARCHIVED' | 'SPAM';

export interface ContactMessage {
	_id: string;
	name: string;
	email: string;
	subject: string;
	message: string;
	status: ContactMessageStatus;
	locale?: string | null;
	createdAt: string;
}

export interface ContactMessages {
	list: ContactMessage[];
	metaCounter?: TotalCounter[] | null;
}

export type CommentStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SPAM';

export interface AdminComment {
	_id: string;
	authorName: string;
	authorEmail?: string | null;
	parentId?: string | null;
	content: string;
	status: CommentStatus;
	isOwnerReply: boolean;
	createdAt: string;
	article?: { _id?: string; slug: string; title: LocalizedText } | null;
}

export interface AdminComments {
	list: AdminComment[];
	metaCounter?: TotalCounter[] | null;
}

/** An article as the admin sees it (drafts too). */
export interface AdminArticle {
	_id: string;
	slug: string;
	title: LocalizedText;
	excerpt: LocalizedText;
	content?: LocalizedText | null;
	category: string;
	tags: string[];
	cover?: {
		url: string;
		width?: number | null;
		height?: number | null;
		blurDataUrl?: string | null;
		alt?: LocalizedText | null;
	} | null;
	status: 'DRAFT' | 'PUBLISHED';
	publishedAt?: string | null;
	featured: boolean;
	readingTime?: { en?: number | null; ko?: number | null } | null;
	viewCount: number;
	likeCount: number;
	commentCount: number;
	updatedAt: string;
}

export interface AdminArticles {
	list: AdminArticle[];
	metaCounter?: TotalCounter[] | null;
}

/** What POST /upload answers. */
export interface UploadedFile {
	_id: string;
	url: string;
	width?: number | null;
	height?: number | null;
	blurDataUrl?: string | null;
}

/** A project as the admin edits it. */
export interface AdminProject {
	_id: string;
	slug: string;
	title: string;
	subtitle: LocalizedText;
	summary: LocalizedText;
	category: string;
	status: 'COMPLETED' | 'IN_PROGRESS';
	order: number;
	showOnHome: boolean;
	isPublished: boolean;
	links?: { live?: string | null; github?: string | null; demo?: string | null } | null;
	skillIds: string[];
	theme?: { accent?: string | null; dark?: boolean | null } | null;
	media?: {
		cover?: { url: string; width?: number | null; height?: number | null; blurDataUrl?: string | null } | null;
	} | null;
}

export type UploadFolderKey = 'PROFILE' | 'PROJECTS' | 'ARTICLES' | 'EXPERIENCE' | 'EDUCATION' | 'SKILLS' | 'OTHER';

/** A file in the media library; usedIn names the places the site shows it. */
export interface MediaFile {
	_id: string;
	folder: UploadFolderKey;
	path: string;
	url: string;
	originalName: string;
	mimeType: string;
	size: number;
	width?: number | null;
	height?: number | null;
	blurDataUrl?: string | null;
	createdAt: string;
	usedIn?: string[] | null;
}

export interface MediaFiles {
	list: MediaFile[];
	metaCounter: { total: number }[];
}
