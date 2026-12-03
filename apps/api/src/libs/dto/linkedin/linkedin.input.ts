import { Field, InputType } from '@nestjs/graphql';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsMongoId,
  IsOptional,
  Length,
  Matches,
} from 'class-validator';
import {
  LinkedInPostFormat,
  PublishDestination,
} from '../../enums/linkedin.enum';

/** The LinkedIn version of an article: format, own caption, hashtags. */
@InputType()
export class LinkedInPostInput {
  @IsMongoId()
  @Field(() => String)
  articleId: string;

  @IsEnum(LinkedInPostFormat)
  @Field(() => LinkedInPostFormat)
  format: LinkedInPostFormat;

  @IsOptional()
  @Length(0, 2800)
  @Field(() => String, { nullable: true })
  caption?: string;

  /** letters, digits and "_" only, without "#" */
  @IsArray()
  @ArrayMaxSize(10)
  @Matches(/^[\p{L}\p{N}_]{1,50}$/u, { each: true })
  @Field(() => [String])
  hashtags: string[];
}

@InputType()
export class PublishInput {
  @IsMongoId()
  @Field(() => String)
  articleId: string;

  @IsEnum(PublishDestination)
  @Field(() => PublishDestination)
  destination: PublishDestination;
}
