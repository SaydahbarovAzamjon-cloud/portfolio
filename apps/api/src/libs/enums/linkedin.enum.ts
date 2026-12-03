import { registerEnumType } from '@nestjs/graphql';

/** How the LinkedIn post is written. */
export enum LinkedInPostFormat {
  /** made from the article: title, short intro, link card, hashtags */
  LINK = 'LINK',
  /** the admin's own caption (the link card is still attached when the article is public) */
  CUSTOM = 'CUSTOM',
}
registerEnumType(LinkedInPostFormat, { name: 'LinkedInPostFormat' });

/** Publishing state on one platform. */
export enum PublishStatus {
  DRAFT = 'DRAFT',
  /** being sent right now (also the lock that stops a second, duplicate post) */
  PENDING = 'PENDING',
  PUBLISHED = 'PUBLISHED',
  FAILED = 'FAILED',
  /** the admin dropped LinkedIn for this article */
  CANCELLED = 'CANCELLED',
}
registerEnumType(PublishStatus, { name: 'PublishStatus' });

/** Where to publish. */
export enum PublishDestination {
  PORTFOLIO = 'PORTFOLIO',
  LINKEDIN = 'LINKEDIN',
  BOTH = 'BOTH',
}
registerEnumType(PublishDestination, { name: 'PublishDestination' });

/** One platform, in the publishing history. */
export enum PublishPlatform {
  PORTFOLIO = 'PORTFOLIO',
  LINKEDIN = 'LINKEDIN',
}
registerEnumType(PublishPlatform, { name: 'PublishPlatform' });
