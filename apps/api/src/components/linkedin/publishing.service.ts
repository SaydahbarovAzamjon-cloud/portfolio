import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ArticleStatus } from '../../libs/enums/article.enum';
import {
  LinkedInPostFormat,
  PublishDestination,
  PublishPlatform,
  PublishStatus,
} from '../../libs/enums/linkedin.enum';
import { Message } from '../../libs/enums/common.enum';
import {
  ArticleLinkedIn,
  PlatformResult,
  PublishLog,
  PublishResult,
} from '../../libs/dto/linkedin/linkedin';
import {
  LinkedInPostInput,
  PublishInput,
} from '../../libs/dto/linkedin/linkedin.input';
import {
  LinkedInError,
  LinkedInPostRequest,
  LinkedInService,
} from './linkedin.service';

/** A send that has not finished within this time is treated as dead, so it can be retried. */
const STALE_PENDING_MS = 2 * 60 * 1000;
/** LinkedIn's limit for post text. */
const MAX_COMMENTARY = 3000;

interface ArticleLinkedInDoc {
  format: LinkedInPostFormat;
  caption?: string;
  hashtags: string[];
  status: PublishStatus;
  postId?: string;
  postUrl?: string;
  publishedAt?: Date;
  lastError?: string;
  attempts: number;
  lastAttemptAt?: Date;
}

interface PublishLogDoc {
  _id: Types.ObjectId;
  articleId: Types.ObjectId;
  articleTitle?: string;
  platform: PublishPlatform;
  status: PublishStatus;
  postId?: string;
  postUrl?: string;
  error?: string;
  createdAt: Date;
}

interface ArticleDoc {
  _id: Types.ObjectId;
  slug: string;
  title: { en: string; ko?: string };
  excerpt: { en: string; ko?: string };
  tags: string[];
  cover?: { url: string; alt?: { en: string } };
  status: ArticleStatus;
  linkedin?: ArticleLinkedInDoc;
}

/**
 * LinkedIn "little text" (post commentary): these characters must be escaped,
 * or LinkedIn cuts the text at them.
 */
const escapeLittleText = (text: string): string =>
  text.replace(/[\\|{}@[\]()<>#*_~]/g, (char) => `\\${char}`);

const hashtagMarkup = (tags: string[]): string =>
  tags.map((tag) => `{hashtag|\\#|${tag}}`).join(' ');

/**
 * Publishing one article to the portfolio and/or LinkedIn.
 * Each platform is done on its own: a LinkedIn failure never undoes the portfolio,
 * and every attempt is written to the history.
 * Duplicates: the article is switched to PENDING in one atomic update before anything is sent;
 * a second request finds it PENDING or PUBLISHED and stops.
 */
@Injectable()
export class PublishingService {
  private readonly logger = new Logger(PublishingService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly linkedin: LinkedInService,
    @InjectModel('Article') private readonly articleModel: Model<ArticleDoc>,
    @InjectModel('PublishLog') private readonly logModel: Model<PublishLogDoc>,
  ) {}

  /*** READ ***/

  public async getArticleLinkedIn(articleId: string): Promise<ArticleLinkedIn> {
    return this.toView(await this.findArticle(articleId));
  }

  public async getHistory(
    articleId?: string,
    limit = 30,
  ): Promise<PublishLog[]> {
    const filter = articleId
      ? { articleId: new Types.ObjectId(articleId) }
      : {};
    const rows = await this.logModel
      .find(filter)
      .sort({ createdAt: -1 })
      .limit(Math.min(Math.max(limit, 1), 100))
      .lean<PublishLogDoc[]>();
    return rows.map((row) => ({
      ...row,
      _id: String(row._id),
      articleId: String(row.articleId),
    }));
  }

  /*** EDIT ***/

  /** Saves the LinkedIn version (format, caption, hashtags). Not allowed once it is posted. */
  public async updatePost(input: LinkedInPostInput): Promise<ArticleLinkedIn> {
    const article = await this.findArticle(input.articleId);
    const status = article.linkedin?.status ?? PublishStatus.DRAFT;
    if (
      status === PublishStatus.PUBLISHED ||
      status === PublishStatus.PENDING
    ) {
      throw new ConflictException(
        'This article is already on LinkedIn (or being posted); it cannot be changed.',
      );
    }
    if (input.format === LinkedInPostFormat.CUSTOM && !input.caption?.trim()) {
      throw new BadRequestException(
        'Write the LinkedIn caption, or use the article link format.',
      );
    }
    const updated = await this.articleModel
      .findByIdAndUpdate(
        article._id,
        {
          $set: {
            'linkedin.format': input.format,
            'linkedin.caption': input.caption?.trim() ?? '',
            'linkedin.hashtags': [
              ...new Set(input.hashtags.map((tag) => tag.replace(/^#/, ''))),
            ],
            // a cancelled LinkedIn post is planned again once it is edited
            ...(status === PublishStatus.CANCELLED
              ? { 'linkedin.status': PublishStatus.DRAFT }
              : {}),
          },
        },
        { new: true },
      )
      .lean();
    return this.toView(updated as ArticleDoc);
  }

  /** Drops LinkedIn for this article (not once it is posted). */
  public async cancelLinkedIn(articleId: string): Promise<ArticleLinkedIn> {
    const article = await this.findArticle(articleId);
    const updated = await this.articleModel
      .findOneAndUpdate(
        {
          _id: article._id,
          'linkedin.status': {
            $nin: [PublishStatus.PUBLISHED, PublishStatus.PENDING],
          },
        },
        { $set: { 'linkedin.status': PublishStatus.CANCELLED } },
        { new: true },
      )
      .lean();
    if (!updated)
      throw new ConflictException(
        'Already on LinkedIn (or being posted); it cannot be cancelled.',
      );
    await this.log(updated, PublishPlatform.LINKEDIN, PublishStatus.CANCELLED);
    return this.toView(updated);
  }

  /*** PUBLISH ***/

  public async publish(input: PublishInput): Promise<PublishResult> {
    const results: PlatformResult[] = [];
    const toPortfolio = input.destination !== PublishDestination.LINKEDIN;
    const toLinkedIn = input.destination !== PublishDestination.PORTFOLIO;

    // 1. portfolio first: the LinkedIn post links to it
    if (toPortfolio)
      results.push(await this.publishToPortfolio(input.articleId));
    // 2. LinkedIn on its own; its failure is reported, the portfolio stays published
    if (toLinkedIn) results.push(await this.publishToLinkedIn(input.articleId));

    return {
      results,
      linkedin: await this.getArticleLinkedIn(input.articleId),
    };
  }

  private async publishToPortfolio(articleId: string): Promise<PlatformResult> {
    const article = await this.findArticle(articleId);
    if (article.status !== ArticleStatus.PUBLISHED) {
      // save() runs the schema hooks (publishedAt is set there)
      const doc = await this.articleModel.findById(article._id);
      if (!doc) throw new NotFoundException(Message.NO_DATA_FOUND);
      doc.status = ArticleStatus.PUBLISHED;
      await doc.save();
      await this.log(
        article,
        PublishPlatform.PORTFOLIO,
        PublishStatus.PUBLISHED,
        {
          postUrl: this.articleUrl(article.slug),
        },
      );
    }
    return {
      platform: PublishPlatform.PORTFOLIO,
      status: PublishStatus.PUBLISHED,
      postUrl: this.articleUrl(article.slug),
    };
  }

  private async publishToLinkedIn(articleId: string): Promise<PlatformResult> {
    const id = new Types.ObjectId(articleId);
    const staleBefore = new Date(Date.now() - STALE_PENDING_MS);

    // 1. take the lock: only one request can move it to PENDING
    const locked = await this.articleModel
      .findOneAndUpdate(
        {
          _id: id,
          $or: [
            {
              'linkedin.status': {
                $nin: [PublishStatus.PUBLISHED, PublishStatus.PENDING],
              },
            },
            {
              'linkedin.status': PublishStatus.PENDING,
              'linkedin.lastAttemptAt': { $lt: staleBefore },
            },
          ],
        },
        {
          $set: {
            'linkedin.status': PublishStatus.PENDING,
            'linkedin.lastAttemptAt': new Date(),
          },
          $inc: { 'linkedin.attempts': 1 },
        },
        { new: true },
      )
      .lean<ArticleDoc>();

    if (!locked) {
      const current = await this.findArticle(articleId);
      const status = current.linkedin?.status;
      return {
        platform: PublishPlatform.LINKEDIN,
        status: status ?? PublishStatus.DRAFT,
        postUrl: current.linkedin?.postUrl,
        error:
          status === PublishStatus.PUBLISHED
            ? 'Already posted on LinkedIn; not posting it twice.'
            : 'A LinkedIn post for this article is being sent right now.',
      };
    }

    // 2. send
    try {
      const postId = await this.linkedin.createPost(
        await this.buildPost(locked),
      );
      const postUrl = `https://www.linkedin.com/feed/update/${postId}/`;
      await this.articleModel.updateOne(
        { _id: id },
        {
          $set: {
            'linkedin.status': PublishStatus.PUBLISHED,
            'linkedin.postId': postId,
            'linkedin.postUrl': postUrl,
            'linkedin.publishedAt': new Date(),
            'linkedin.lastError': '',
          },
        },
      );
      await this.log(
        locked,
        PublishPlatform.LINKEDIN,
        PublishStatus.PUBLISHED,
        { postId, postUrl },
      );
      return {
        platform: PublishPlatform.LINKEDIN,
        status: PublishStatus.PUBLISHED,
        postUrl,
      };
    } catch (err) {
      const error =
        err instanceof LinkedInError || err instanceof BadRequestException
          ? err.message
          : Message.SOMETHING_WENT_WRONG;
      if (!(err instanceof LinkedInError)) this.logger.error(err);
      await this.articleModel.updateOne(
        { _id: id },
        {
          $set: {
            'linkedin.status': PublishStatus.FAILED,
            'linkedin.lastError': error,
          },
        },
      );
      await this.log(locked, PublishPlatform.LINKEDIN, PublishStatus.FAILED, {
        error,
      });
      return {
        platform: PublishPlatform.LINKEDIN,
        status: PublishStatus.FAILED,
        error,
      };
    }
  }

  /*** THE POST ***/

  /** The text and the attachment for LinkedIn, from the article and its LinkedIn settings. */
  private async buildPost(article: ArticleDoc): Promise<LinkedInPostRequest> {
    const settings = article.linkedin;
    const isPublic = article.status === ArticleStatus.PUBLISHED;
    if (settings?.format !== LinkedInPostFormat.CUSTOM && !isPublic) {
      throw new BadRequestException(
        'The article link post needs the article to be published on the portfolio first (or use a custom post).',
      );
    }
    const commentary = this.commentary(article, true);
    if (commentary.length > MAX_COMMENTARY) {
      throw new BadRequestException(
        `The LinkedIn text is too long (${commentary.length} / ${MAX_COMMENTARY}).`,
      );
    }

    const image = article.cover?.url
      ? await this.linkedin.uploadImage(article.cover.url)
      : null;
    if (isPublic) {
      // a link card: LinkedIn's Posts API does not read the page, so title / picture are sent here
      return {
        commentary,
        article: {
          source: this.articleUrl(article.slug),
          title: article.title.en,
          description: article.excerpt.en,
          ...(image ? { thumbnail: image } : {}),
        },
      };
    }
    return {
      commentary,
      ...(image
        ? {
            image: {
              id: image,
              altText: article.cover?.alt?.en ?? article.title.en,
            },
          }
        : {}),
    };
  }

  /**
   * The post text. `markup`: LinkedIn's escaped form; otherwise plain text for the admin preview.
   * LINK: title, intro (excerpt), link, hashtags. CUSTOM: own caption, link (when public), hashtags.
   */
  private commentary(article: ArticleDoc, markup: boolean): string {
    const settings = article.linkedin;
    const tags = settings?.hashtags?.length
      ? settings.hashtags
      : this.defaultHashtags(article);
    const text = (value: string) => (markup ? escapeLittleText(value) : value);
    const hashtags = markup
      ? hashtagMarkup(tags)
      : tags.map((tag) => `#${tag}`).join(' ');
    const link =
      article.status === ArticleStatus.PUBLISHED || !markup
        ? this.articleUrl(article.slug)
        : '';

    const parts =
      settings?.format === LinkedInPostFormat.CUSTOM
        ? [text(settings.caption ?? ''), link]
        : [
            text(article.title.en),
            text(article.excerpt.en),
            link ? `${text('Read the full article:')}\n${link}` : '',
          ];
    return [...parts, hashtags].filter(Boolean).join('\n\n');
  }

  /** From the article's tags: "computer vision" → ComputerVision. */
  private defaultHashtags(article: ArticleDoc): string[] {
    return article.tags
      .map((tag) =>
        tag
          .split(/[^\p{L}\p{N}]+/u)
          .filter(Boolean)
          .map((word) => word[0].toUpperCase() + word.slice(1))
          .join(''),
      )
      .filter(Boolean)
      .slice(0, 5);
  }

  private articleUrl(slug: string): string {
    const site =
      this.config.get<string>('SITE_URL') ||
      this.config.getOrThrow<string>('FRONTEND_URL');
    return `${site.replace(/\/$/, '')}/journal/${slug}`;
  }

  /*** HELPERS ***/

  private async findArticle(articleId: string): Promise<ArticleDoc> {
    if (!Types.ObjectId.isValid(articleId))
      throw new BadRequestException(Message.BAD_REQUEST);
    const article = await this.articleModel
      .findById(articleId)
      .lean<ArticleDoc>();
    if (!article) throw new NotFoundException(Message.NO_DATA_FOUND);
    return article;
  }

  private toView(article: ArticleDoc): ArticleLinkedIn {
    const settings = article.linkedin;
    return {
      articleId: String(article._id),
      format: settings?.format ?? LinkedInPostFormat.LINK,
      caption: settings?.caption,
      hashtags: settings?.hashtags?.length
        ? settings.hashtags
        : this.defaultHashtags(article),
      status: settings?.status ?? PublishStatus.DRAFT,
      postId: settings?.postId,
      postUrl: settings?.postUrl,
      publishedAt: settings?.publishedAt,
      lastError: settings?.lastError || undefined,
      attempts: settings?.attempts ?? 0,
      lastAttemptAt: settings?.lastAttemptAt,
      preview: this.commentary(article, false),
      articleUrl: this.articleUrl(article.slug),
    };
  }

  private async log(
    article: ArticleDoc,
    platform: PublishPlatform,
    status: PublishStatus,
    extra: { postId?: string; postUrl?: string; error?: string } = {},
  ): Promise<void> {
    await this.logModel.create({
      articleId: article._id,
      articleTitle: article.title.en,
      platform,
      status,
      ...extra,
    });
  }
}
