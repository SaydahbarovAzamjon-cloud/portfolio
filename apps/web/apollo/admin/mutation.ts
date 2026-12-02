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
