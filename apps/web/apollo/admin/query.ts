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
				content
				status
				isOwnerReply
				createdAt
				article {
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
