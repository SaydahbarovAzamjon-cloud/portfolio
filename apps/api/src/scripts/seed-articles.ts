import { Logger, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { MongooseModule, getModelToken } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DatabaseModule } from '../database/database.module';
import { ArticleStatus } from '../libs/enums/article.enum';
import { envValidationSchema } from '../libs/env.validation';
import ArticleSchema from '../schemas/Article.model';
import { SEED_ARTICLES } from './articles';

/**
 * Publishes the first journal articles (scripts/articles.ts).
 * Safe to run again: an article that already exists (same slug) gets its text updated,
 * while its date and its views / likes / comments stay as they are.
 * Usage: `pnpm seed:articles`.
 */
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: envValidationSchema,
    }),
    DatabaseModule,
    MongooseModule.forFeature([{ name: 'Article', schema: ArticleSchema }]),
  ],
})
class SeedModule {}

async function seedArticles(): Promise<void> {
  const logger = new Logger('SeedArticles');
  const app = await NestFactory.createApplicationContext(SeedModule, {
    logger: ['error', 'warn', 'log'],
  });

  try {
    const articleModel = app.get<Model<Record<string, unknown>>>(
      getModelToken('Article'),
    );
    const day = 24 * 60 * 60 * 1000;

    for (const item of SEED_ARTICLES) {
      const existing = await articleModel.findOne({ slug: item.slug }).exec();
      const fields = {
        title: item.title,
        excerpt: item.excerpt,
        content: item.content,
        category: item.category,
        tags: item.tags,
        featured: item.featured,
        status: ArticleStatus.PUBLISHED,
      };

      // save() (not an update query) so the schema computes the reading time
      if (existing) {
        existing.set(fields);
        await existing.save();
        logger.log(`Updated: ${item.slug}`);
      } else {
        await new articleModel({
          ...fields,
          slug: item.slug,
          publishedAt: new Date(Date.now() - item.daysAgo * day),
        }).save();
        logger.log(`Published: ${item.slug}`);
      }
    }
  } catch (err) {
    logger.error((err as Error).message);
    process.exitCode = 1;
  } finally {
    await app.close();
  }
}

void seedArticles();
