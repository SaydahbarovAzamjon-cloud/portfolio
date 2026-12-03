import { gql } from '@apollo/client';

/**************************
 *          AUTH          *
 *************************/

export const GET_ME = gql`
	query Me {
		me {
			_id
			email
			role
			lastLoginAt
		}
	}
`;

/**************************
 *        DASHBOARD       *
 *************************/

export const GET_DASHBOARD = gql`
	query GetDashboardByAdmin($input: DashboardInquiry) {
		getDashboardByAdmin(input: $input) {
			days
			visitors
			newVisitors
			visits
			pageViews
			totalVisitors
			newMessages
			pendingComments
			daily {
				date
				visitors
				pageViews
			}
			topPages {
				label
				count
			}
			sources {
				label
				count
			}
		}
	}
`;

export const GET_CONTACT_MESSAGES = gql`
	query GetContactMessagesByAdmin($input: ContactMessagesInquiry) {
		getContactMessagesByAdmin(input: $input) {
			list {
				_id
				name
				email
				subject
				message
				status
				createdAt
			}
			metaCounter {
				total
			}
		}
	}
`;

export const GET_COMMENTS_BY_ADMIN = gql`
	query GetCommentsByAdmin($input: CommentsInquiry) {
		getCommentsByAdmin(input: $input) {
			list {
				_id
				authorName
				authorEmail
				parentId
				content
				status
				isOwnerReply
				createdAt
				article {
					_id
					slug
					title {
						en
						ko
					}
				}
			}
			metaCounter {
				total
			}
		}
	}
`;

/**************************
 *         JOURNAL        *
 *************************/

const ADMIN_ARTICLE_FIELDS = `
	_id
	slug
	title {
		en
		ko
	}
	excerpt {
		en
		ko
	}
	category
	tags
	cover {
		url
		width
		height
		blurDataUrl
		alt {
			en
			ko
		}
	}
	status
	publishedAt
	featured
	readingTime {
		en
		ko
	}
	viewCount
	likeCount
	commentCount
	updatedAt
`;

export const GET_ALL_ARTICLES_BY_ADMIN = gql`
	query GetAllArticlesByAdmin($input: AllArticlesInquiry) {
		getAllArticlesByAdmin(input: $input) {
			list {
				${ADMIN_ARTICLE_FIELDS}
			}
			metaCounter {
				total
			}
		}
	}
`;

export const GET_ARTICLE_BY_ADMIN = gql`
	query GetArticleByAdmin($articleId: String!) {
		getArticleByAdmin(articleId: $articleId) {
			${ADMIN_ARTICLE_FIELDS}
			content {
				en
				ko
			}
		}
	}
`;

export const GET_CONTACT_MESSAGE = gql`
	query GetContactMessageByAdmin($messageId: String!) {
		getContactMessageByAdmin(messageId: $messageId) {
			_id
			name
			email
			subject
			message
			locale
			status
			createdAt
		}
	}
`;

/**************************
 *        PROJECTS        *
 *************************/

export const GET_ALL_PROJECTS_BY_ADMIN = gql`
	query GetAllProjectsByAdmin {
		getAllProjectsByAdmin {
			_id
			slug
			title
			subtitle {
				en
				ko
			}
			summary {
				en
				ko
			}
			category
			status
			order
			showOnHome
			isPublished
			links {
				live
				github
				demo
			}
			skillIds
			theme {
				accent
				dark
			}
			media {
				cover {
					url
					width
					height
					blurDataUrl
				}
			}
		}
	}
`;

/**************************
 *   EXPERIENCE / EDUCATION
 *************************/

export const GET_EXPERIENCES_BY_ADMIN = gql`
	query GetExperiencesByAdmin {
		getExperiences {
			_id
			company
			companyLogo {
				url
				width
				height
				blurDataUrl
			}
			companyImage {
				url
				width
				height
				blurDataUrl
			}
			role {
				en
				ko
			}
			location {
				en
				ko
			}
			employmentType
			startDate
			endDate
			summary {
				en
				ko
			}
			responsibilities {
				en
				ko
			}
			skillIds
			order
		}
	}
`;

/**************************
 *          MEDIA         *
 *************************/

export const GET_UPLOADS_BY_ADMIN = gql`
	query GetUploadsByAdmin($input: UploadsInquiry) {
		getUploadsByAdmin(input: $input) {
			list {
				_id
				folder
				path
				url
				originalName
				mimeType
				size
				width
				height
				blurDataUrl
				createdAt
				usedIn
			}
			metaCounter {
				total
			}
		}
	}
`;

/**************************
 *   LINKEDIN PUBLISHING   *
 *************************/

export const ARTICLE_LINKEDIN_FIELDS = `
	articleId
	format
	caption
	hashtags
	status
	postId
	postUrl
	publishedAt
	lastError
	attempts
	lastAttemptAt
	preview
	articleUrl
`;

export const GET_LINKEDIN_CONNECTION = gql`
	query GetLinkedInConnection {
		getLinkedInConnection {
			configured
			connected
			expired
			expiresSoon
			name
			email
			picture
			expiresAt
			connectedAt
		}
	}
`;

export const GET_ARTICLE_LINKEDIN = gql`
	query GetArticleLinkedInByAdmin($articleId: String!) {
		getArticleLinkedInByAdmin(articleId: $articleId) {
			${ARTICLE_LINKEDIN_FIELDS}
		}
	}
`;

export const GET_PUBLISHING_HISTORY = gql`
	query GetPublishingHistory($articleId: String, $limit: Int) {
		getPublishingHistory(articleId: $articleId, limit: $limit) {
			_id
			articleId
			articleTitle
			platform
			status
			postId
			postUrl
			error
			createdAt
		}
	}
`;
