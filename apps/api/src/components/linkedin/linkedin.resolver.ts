import { UseGuards } from '@nestjs/common';
import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import {
  ArticleLinkedIn,
  LinkedInConnection,
  LinkedInDisconnectResult,
  PublishLog,
  PublishResult,
} from '../../libs/dto/linkedin/linkedin';
import {
  LinkedInPostInput,
  PublishInput,
} from '../../libs/dto/linkedin/linkedin.input';
import { UserRole } from '../../libs/enums/user.enum';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { LinkedInService } from './linkedin.service';
import { PublishingService } from './publishing.service';

/** Admin only: LinkedIn connection, the LinkedIn version of articles, publishing and its history. */
@Resolver()
export class LinkedInResolver {
  constructor(
    private readonly linkedin: LinkedInService,
    private readonly publishing: PublishingService,
  ) {}

  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @Query(() => LinkedInConnection)
  public async getLinkedInConnection(): Promise<LinkedInConnection> {
    return await this.linkedin.getConnection();
  }

  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @Query(() => ArticleLinkedIn)
  public async getArticleLinkedInByAdmin(
    @Args('articleId') articleId: string,
  ): Promise<ArticleLinkedIn> {
    return await this.publishing.getArticleLinkedIn(articleId);
  }

  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @Query(() => [PublishLog])
  public async getPublishingHistory(
    @Args('articleId', { nullable: true }) articleId?: string,
    @Args('limit', { type: () => Int, nullable: true }) limit?: number,
  ): Promise<PublishLog[]> {
    return await this.publishing.getHistory(articleId, limit ?? 30);
  }

  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @Mutation(() => ArticleLinkedIn)
  public async updateLinkedInPostByAdmin(
    @Args('input') input: LinkedInPostInput,
  ): Promise<ArticleLinkedIn> {
    return await this.publishing.updatePost(input);
  }

  /** PORTFOLIO, LINKEDIN or BOTH; each platform reports its own result. Also used to retry LinkedIn. */
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @Mutation(() => PublishResult)
  public async publishArticleByAdmin(
    @Args('input') input: PublishInput,
  ): Promise<PublishResult> {
    return await this.publishing.publish(input);
  }

  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @Mutation(() => ArticleLinkedIn)
  public async cancelLinkedInByAdmin(
    @Args('articleId') articleId: string,
  ): Promise<ArticleLinkedIn> {
    return await this.publishing.cancelLinkedIn(articleId);
  }

  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @Mutation(() => LinkedInDisconnectResult)
  public async disconnectLinkedInByAdmin(): Promise<LinkedInDisconnectResult> {
    await this.linkedin.disconnect();
    return { message: 'LinkedIn disconnected.' };
  }
}
