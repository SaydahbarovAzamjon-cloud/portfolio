import { Schema } from 'mongoose';

/**
 * The one connected LinkedIn member (the site owner).
 * The access token is stored encrypted (libs/crypto.ts) and never leaves the API.
 * LinkedIn gives these apps no refresh token: after `expiresAt` the admin connects again.
 */
const LinkedInAccountSchema = new Schema(
  {
    /** OpenID `sub`: the member id used in urn:li:person:{sub} */
    memberId: { type: String, required: true, unique: true },
    name: { type: String },
    email: { type: String },
    picture: { type: String },
    accessToken: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    scopes: { type: [String], default: [] },
  },
  { timestamps: true, collection: 'linkedin_accounts' },
);

export default LinkedInAccountSchema;
