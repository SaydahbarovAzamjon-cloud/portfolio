import { gql } from '@apollo/client';
import { ARTICLE_LINKEDIN_FIELDS } from './query';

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

/**************************
 *          SKILLS        *
 *************************/

export const CREATE_SKILL_CATEGORY = gql`
	mutation CreateSkillCategoryByAdmin($input: SkillCategoryInput!) {
		createSkillCategoryByAdmin(input: $input) {
			data {
				_id
			}
		}
	}
`;

export const UPDATE_SKILL_CATEGORY = gql`
	mutation UpdateSkillCategoryByAdmin($input: SkillCategoryUpdate!) {
		updateSkillCategoryByAdmin(input: $input) {
			data {
				_id
			}
		}
	}
`;

export const REMOVE_SKILL_CATEGORY = gql`
	mutation RemoveSkillCategoryByAdmin($categoryId: String!) {
		removeSkillCategoryByAdmin(categoryId: $categoryId) {
			message
		}
	}
`;

export const CREATE_SKILL = gql`
	mutation CreateSkillByAdmin($input: SkillInput!) {
		createSkillByAdmin(input: $input) {
			data {
				_id
			}
		}
	}
`;

export const UPDATE_SKILL = gql`
	mutation UpdateSkillByAdmin($input: SkillUpdate!) {
		updateSkillByAdmin(input: $input) {
			data {
				_id
				featured
			}
		}
	}
`;

export const REMOVE_SKILL = gql`
	mutation RemoveSkillByAdmin($skillId: String!) {
		removeSkillByAdmin(skillId: $skillId) {
			message
		}
	}
`;

/**************************
 *   EXPERIENCE / EDUCATION
 *************************/

export const CREATE_EXPERIENCE = gql`
	mutation CreateExperienceByAdmin($input: ExperienceInput!) {
		createExperienceByAdmin(input: $input) {
			data {
				_id
			}
		}
	}
`;

export const UPDATE_EXPERIENCE = gql`
	mutation UpdateExperienceByAdmin($input: ExperienceUpdate!) {
		updateExperienceByAdmin(input: $input) {
			data {
				_id
			}
		}
	}
`;

export const REMOVE_EXPERIENCE = gql`
	mutation RemoveExperienceByAdmin($experienceId: String!) {
		removeExperienceByAdmin(experienceId: $experienceId) {
			message
		}
	}
`;

export const CREATE_EDUCATION = gql`
	mutation CreateEducationByAdmin($input: EducationInput!) {
		createEducationByAdmin(input: $input) {
			data {
				_id
			}
		}
	}
`;

export const UPDATE_EDUCATION = gql`
	mutation UpdateEducationByAdmin($input: EducationUpdate!) {
		updateEducationByAdmin(input: $input) {
			data {
				_id
			}
		}
	}
`;

export const REMOVE_EDUCATION = gql`
	mutation RemoveEducationByAdmin($educationId: String!) {
		removeEducationByAdmin(educationId: $educationId) {
			message
		}
	}
`;

/**************************
 *         PROFILE        *
 *************************/

export const UPDATE_PROFILE = gql`
	mutation UpdateProfileByAdmin($input: ProfileUpdate!) {
		updateProfileByAdmin(input: $input) {
			message
		}
	}
`;

/**************************
 *          MEDIA         *
 *************************/

export const REMOVE_UPLOAD = gql`
	mutation RemoveUploadByAdmin($uploadId: String!, $detach: Boolean) {
		removeUploadByAdmin(uploadId: $uploadId, detach: $detach) {
			message
		}
	}
`;

/**************************
 *        SETTINGS        *
 *************************/

export const REQUEST_PASSWORD_CODE = gql`
	mutation RequestPasswordCodeByAdmin {
		requestPasswordCodeByAdmin {
			message
		}
	}
`;

export const CHANGE_PASSWORD = gql`
	mutation ChangePasswordByAdmin($input: ChangePasswordInput!) {
		changePasswordByAdmin(input: $input) {
			message
		}
	}
`;

/**************************
 *   LINKEDIN PUBLISHING   *
 *************************/

export const UPDATE_LINKEDIN_POST = gql`
	mutation UpdateLinkedInPostByAdmin($input: LinkedInPostInput!) {
		updateLinkedInPostByAdmin(input: $input) {
			${ARTICLE_LINKEDIN_FIELDS}
		}
	}
`;

export const PUBLISH_ARTICLE = gql`
	mutation PublishArticleByAdmin($input: PublishInput!) {
		publishArticleByAdmin(input: $input) {
			results {
				platform
				status
				error
				postUrl
			}
			linkedin {
				${ARTICLE_LINKEDIN_FIELDS}
			}
		}
	}
`;

export const CANCEL_LINKEDIN = gql`
	mutation CancelLinkedInByAdmin($articleId: String!) {
		cancelLinkedInByAdmin(articleId: $articleId) {
			${ARTICLE_LINKEDIN_FIELDS}
		}
	}
`;

export const DISCONNECT_LINKEDIN = gql`
	mutation DisconnectLinkedInByAdmin {
		disconnectLinkedInByAdmin {
			message
		}
	}
`;
