import { gql } from '@apollo/client';

/**************************
 *          AUTH          *
 *************************/

export const LOGIN = gql`
	mutation Login($input: LoginInput!) {
		login(input: $input) {
			message
			accessTokenExpiresAt
			admin {
				_id
				email
				role
				lastLoginAt
			}
		}
	}
`;

export const LOGOUT = gql`
	mutation Logout {
		logout
	}
`;

/**************************
 *        COMMENTS        *
 *************************/

export const UPDATE_COMMENT_STATUS = gql`
	mutation UpdateCommentStatusByAdmin($input: CommentStatusUpdate!) {
		updateCommentStatusByAdmin(input: $input) {
			data {
				_id
				status
			}
		}
	}
`;

export const REMOVE_COMMENT = gql`
	mutation RemoveCommentByAdmin($commentId: String!) {
		removeCommentByAdmin(commentId: $commentId) {
			message
		}
	}
`;

/**************************
 *         JOURNAL        *
 *************************/

export const CREATE_ARTICLE = gql`
	mutation CreateArticleByAdmin($input: ArticleInput!) {
		createArticleByAdmin(input: $input) {
			data {
				_id
				slug
				status
			}
		}
	}
`;

export const UPDATE_ARTICLE = gql`
	mutation UpdateArticleByAdmin($input: ArticleUpdate!) {
		updateArticleByAdmin(input: $input) {
			data {
				_id
				slug
				status
				featured
			}
		}
	}
`;

export const REMOVE_ARTICLE = gql`
	mutation RemoveArticleByAdmin($articleId: String!) {
		removeArticleByAdmin(articleId: $articleId) {
			message
		}
	}
`;

export const REPLY_COMMENT = gql`
	mutation ReplyCommentByAdmin($input: CommentReplyInput!) {
		replyCommentByAdmin(input: $input) {
			message
		}
	}
`;

/**************************
 *        MESSAGES        *
 *************************/

export const UPDATE_MESSAGE_STATUS = gql`
	mutation UpdateContactMessageStatusByAdmin($input: ContactStatusUpdate!) {
		updateContactMessageStatusByAdmin(input: $input) {
			data {
				_id
				status
			}
		}
	}
`;

export const REMOVE_MESSAGE = gql`
	mutation RemoveContactMessageByAdmin($messageId: String!) {
		removeContactMessageByAdmin(messageId: $messageId) {
			message
		}
	}
`;

/**************************
 *        PROJECTS        *
 *************************/

export const CREATE_PROJECT = gql`
	mutation CreateProjectByAdmin($input: ProjectInput!) {
		createProjectByAdmin(input: $input) {
			data {
				_id
			}
		}
	}
`;

export const UPDATE_PROJECT = gql`
	mutation UpdateProjectByAdmin($input: ProjectUpdate!) {
		updateProjectByAdmin(input: $input) {
			data {
				_id
				order
				showOnHome
				isPublished
			}
		}
	}
`;

export const REMOVE_PROJECT = gql`
	mutation RemoveProjectByAdmin($projectId: String!) {
		removeProjectByAdmin(projectId: $projectId) {
			message
		}
	}
`;
