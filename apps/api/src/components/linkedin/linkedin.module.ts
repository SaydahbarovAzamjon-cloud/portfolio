import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import ArticleSchema from '../../schemas/Article.model';
import LinkedInAccountSchema from '../../schemas/LinkedInAccount.model';
import PublishLogSchema from '../../schemas/PublishLog.model';
import { AuthModule } from '../auth/auth.module';
import { LinkedInController } from './linkedin.controller';
import { LinkedInResolver } from './linkedin.resolver';
import { LinkedInService } from './linkedin.service';
import { PublishingService } from './publishing.service';

/** Publishing Journal articles to LinkedIn (the portfolio stays the source of truth). */
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'Article', schema: ArticleSchema },
      { name: 'LinkedInAccount', schema: LinkedInAccountSchema },
      { name: 'PublishLog', schema: PublishLogSchema },
    ]),
    AuthModule,
  ],
  controllers: [LinkedInController],
  providers: [LinkedInResolver, LinkedInService, PublishingService],
})
export class LinkedInModule {}
