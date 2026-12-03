import { Field, Int, ObjectType } from '@nestjs/graphql';
import {
  LinkedInPostFormat,
  PublishPlatform,
  PublishStatus,
} from '../../enums/linkedin.enum';

/** The LinkedIn side of one article (admin only). */
@ObjectType()
export class ArticleLinkedIn {
  @Field(() => String)
  articleId: string;

  @Field(() => LinkedInPostFormat)
  format: LinkedInPostFormat;

  @Field(() => String, { nullable: true })
  caption?: string;

  @Field(() => [String])
  hashtags: string[];

  @Field(() => PublishStatus)
  status: PublishStatus;

  @Field(() => String, { nullable: true })
  postId?: string;

  @Field(() => String, { nullable: true })
  postUrl?: string;

  @Field(() => Date, { nullable: true })
  publishedAt?: Date;

  @Field(() => String, { nullable: true })
  lastError?: string;

  @Field(() => Int)
  attempts: number;

  @Field(() => Date, { nullable: true })
  lastAttemptAt?: Date;

  /** the text that will be (or was) posted, built by the server */
  @Field(() => String)
  preview: string;

  /** the canonical article URL used in the post */
  @Field(() => String)
  articleUrl: string;
}

/** Is a LinkedIn account connected (no token is ever returned). */
@ObjectType()
export class LinkedInConnection {
  /** LINKEDIN_CLIENT_ID / SECRET / TOKEN_KEY are set */
  @Field(() => Boolean)
  configured: boolean;

  @Field(() => Boolean)
  connected: boolean;

  /** connected but the token has run out: connect again */
  @Field(() => Boolean)
  expired: boolean;

  /** less than 7 days left */
  @Field(() => Boolean)
  expiresSoon: boolean;

  @Field(() => String, { nullable: true })
  name?: string;

  @Field(() => String, { nullable: true })
  email?: string;

  @Field(() => String, { nullable: true })
  picture?: string;

  @Field(() => Date, { nullable: true })
  expiresAt?: Date;

  @Field(() => Date, { nullable: true })
  connectedAt?: Date;
}

@ObjectType()
export class PublishLog {
  @Field(() => String)
  _id: string;

  @Field(() => String)
  articleId: string;

  @Field(() => String, { nullable: true })
  articleTitle?: string;

  @Field(() => PublishPlatform)
  platform: PublishPlatform;

  @Field(() => PublishStatus)
  status: PublishStatus;

  @Field(() => String, { nullable: true })
  postId?: string;

  @Field(() => String, { nullable: true })
  postUrl?: string;

  @Field(() => String, { nullable: true })
  error?: string;

  @Field(() => Date)
  createdAt: Date;
}

/** What happened on one platform in this publish. */
@ObjectType()
export class PlatformResult {
  @Field(() => PublishPlatform)
  platform: PublishPlatform;

  @Field(() => PublishStatus)
  status: PublishStatus;

  @Field(() => String, { nullable: true })
  error?: string;

  @Field(() => String, { nullable: true })
  postUrl?: string;
}

@ObjectType()
export class PublishResult {
  @Field(() => [PlatformResult])
  results: PlatformResult[];

  @Field(() => ArticleLinkedIn)
  linkedin: ArticleLinkedIn;
}

@ObjectType()
export class LinkedInDisconnectResult {
  @Field(() => String)
  message: string;
}
