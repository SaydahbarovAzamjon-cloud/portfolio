import { gql } from '@apollo/client';

/**************************
 *         VISITOR        *
 *************************/

export const TRACK_VISIT = gql`
	mutation TrackVisit($input: TrackVisitInput!) {
		trackVisit(input: $input) {
			message
		}
	}
`;

/**************************
 *         CONTACT        *
 *************************/

export const SEND_CONTACT_MESSAGE = gql`
	mutation SendContactMessage($input: ContactInput!) {
		sendContactMessage(input: $input) {
			message
		}
	}
`;

/**************************
 *         JOURNAL        *
 *************************/

export const LIKE_ARTICLE = gql`
	mutation LikeArticle($articleId: String!) {
		likeArticle(articleId: $articleId) {
			data {
				articleId
				liked
				likeCount
			}
		}
	}
`;

export const SHARE_ARTICLE = gql`
	mutation ShareArticle($articleId: String!) {
		shareArticle(articleId: $articleId) {
			shareCount
		}
	}
`;

export const CREATE_COMMENT = gql`
	mutation CreateComment($input: CommentInput!) {
		createComment(input: $input) {
			message
		}
	}
`;
