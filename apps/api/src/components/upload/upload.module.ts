import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import ArticleSchema from '../../schemas/Article.model';
import EducationSchema from '../../schemas/Education.model';
import ExperienceSchema from '../../schemas/Experience.model';
import ProfileSchema from '../../schemas/Profile.model';
import ProjectSchema from '../../schemas/Project.model';
import SkillSchema from '../../schemas/Skill.model';
import UploadSchema from '../../schemas/Upload.model';
import { AuthModule } from '../auth/auth.module';
import { UploadController } from './upload.controller';
import { UploadResolver } from './upload.resolver';
import { UploadService } from './upload.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'Upload', schema: UploadSchema },
      // read only: to tell where a file is used
      { name: 'Profile', schema: ProfileSchema },
      { name: 'Project', schema: ProjectSchema },
      { name: 'Article', schema: ArticleSchema },
      { name: 'Experience', schema: ExperienceSchema },
      { name: 'Education', schema: EducationSchema },
      { name: 'Skill', schema: SkillSchema },
    ]),
    AuthModule,
  ],
  controllers: [UploadController],
  providers: [UploadResolver, UploadService],
  exports: [UploadService],
})
export class UploadModule {}
