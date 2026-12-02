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
	content: string;
	status: CommentStatus;
	isOwnerReply: boolean;
	createdAt: string;
	article?: { slug: string; title: LocalizedText } | null;
}

export interface AdminComments {
	list: AdminComment[];
	metaCounter?: TotalCounter[] | null;
}
