import { Schema } from 'mongoose';
import { PublishPlatform, PublishStatus } from '../libs/enums/linkedin.enum';

/** History: one row per publishing attempt on one platform. */
const PublishLogSchema = new Schema(
  {
    articleId: { type: Schema.Types.ObjectId, ref: 'Article', required: true },
    /** kept so the history still reads well after the article is removed */
    articleTitle: { type: String },
    platform: { type: String, enum: PublishPlatform, required: true },
    status: { type: String, enum: PublishStatus, required: true },
    postId: { type: String },
    postUrl: { type: String },
    error: { type: String },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'publish_logs',
  },
);

PublishLogSchema.index({ createdAt: -1 });
PublishLogSchema.index({ articleId: 1, createdAt: -1 });

export default PublishLogSchema;
