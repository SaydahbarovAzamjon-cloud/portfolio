import { ArticleCategory } from '../../enums/article.enum';
import { LocalizedText, Media, TotalCounter } from '../common';

export interface ReadingTime {
	en?: number | null;
	ko?: number | null;
}

/** A published journal article, as the list shows it (no content). */
export interface Article {
	_id: string;
	slug: string;
	title: LocalizedText;
	excerpt: LocalizedText;
	category: ArticleCategory;
	tags: string[];
	cover?: Media | null;
	publishedAt?: string | null;
	featured: boolean;
	readingTime?: ReadingTime | null;
	viewCount: number;
	likeCount: number;
	commentCount: number;
}

export interface Articles {
	list: Article[];
	metaCounter?: TotalCounter[] | null;
}

export interface CategoryCount {
	category: ArticleCategory;
	count: number;
}

/** Journal header numbers (published articles only). */
export interface JournalStats {
	totalArticles: number;
	totalViews: number;
	totalLikes: number;
	categories: CategoryCount[];
}
