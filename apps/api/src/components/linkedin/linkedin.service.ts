import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { randomBytes } from 'node:crypto';
import { Model } from 'mongoose';
import { decrypt, encrypt } from '../../libs/crypto';
import { LinkedInConnection } from '../../libs/dto/linkedin/linkedin';

const AUTHORIZE_URL = 'https://www.linkedin.com/oauth/v2/authorization';
const TOKEN_URL = 'https://www.linkedin.com/oauth/v2/accessToken';
const REVOKE_URL = 'https://www.linkedin.com/oauth/v2/revoke';
const USERINFO_URL = 'https://api.linkedin.com/v2/userinfo';
const REST_URL = 'https://api.linkedin.com/rest';
/** identify the member (OpenID) + post as the member */
const SCOPES = ['openid', 'profile', 'email', 'w_member_social'];
const TIMEOUT_MS = 20_000;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

interface LinkedInAccountDoc {
  memberId: string;
  name?: string;
  email?: string;
  picture?: string;
  accessToken: string;
  expiresAt: Date;
  scopes: string[];
  createdAt: Date;
}

/** An error from LinkedIn, with a message the admin can act on. */
export class LinkedInError extends Error {
  constructor(
    message: string,
    /** HTTP status, 0 = network / timeout */
    public readonly status: number,
    /** the token is no longer valid: connect again */
    public readonly reconnect = false,
  ) {
    super(message);
  }
}

/** A post to send: text (little text format) and an optional article card or image. */
export interface LinkedInPostRequest {
  commentary: string;
  article?: {
    source: string;
    title: string;
    description?: string;
    thumbnail?: string;
  };
  image?: { id: string; altText?: string };
}

/**
 * Talks to LinkedIn: OAuth 2.0 (authorization code), the member's identity (OpenID userinfo),
 * image upload (Images API) and posting (Posts API, as urn:li:person:{sub}).
 * The access token stays in the database, encrypted; nothing here returns it.
 */
@Injectable()
export class LinkedInService {
  private readonly logger = new Logger(LinkedInService.name);

  constructor(
    private readonly config: ConfigService,
    @InjectModel('LinkedInAccount')
    private readonly accountModel: Model<LinkedInAccountDoc>,
  ) {}

  /** CLIENT_ID, CLIENT_SECRET and TOKEN_KEY are all set. */
  public isConfigured(): boolean {
    return Boolean(
      this.config.get<string>('LINKEDIN_CLIENT_ID') &&
      this.config.get<string>('LINKEDIN_CLIENT_SECRET') &&
      this.config.get<string>('LINKEDIN_TOKEN_KEY'),
    );
  }

  private get redirectUri(): string {
    return (
      this.config.get<string>('LINKEDIN_REDIRECT_URI') ||
      `${this.config.getOrThrow<string>('APP_URL')}/linkedin/callback`
    );
  }

  private get tokenKey(): string {
    return this.config.getOrThrow<string>('LINKEDIN_TOKEN_KEY');
  }

  /*** OAUTH ***/

  /** A fresh random `state` (CSRF protection) and the LinkedIn consent URL that carries it. */
  public createAuthorization(): { state: string; url: string } {
    const state = randomBytes(24).toString('base64url');
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: this.config.getOrThrow<string>('LINKEDIN_CLIENT_ID'),
      redirect_uri: this.redirectUri,
      state,
      scope: SCOPES.join(' '),
    });
    return { state, url: `${AUTHORIZE_URL}?${params.toString()}` };
  }

  /** Callback: code → access token → who it is → saved (encrypted). Replaces any older connection. */
  public async completeAuthorization(code: string): Promise<void> {
    const token = await this.request<{
      access_token: string;
      expires_in: number;
      scope?: string;
    }>(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: this.redirectUri,
        client_id: this.config.getOrThrow<string>('LINKEDIN_CLIENT_ID'),
        client_secret: this.config.getOrThrow<string>('LINKEDIN_CLIENT_SECRET'),
      }).toString(),
    });

    const scopes = (token.scope ?? '').split(/[ ,]+/).filter(Boolean);
    if (scopes.length && !scopes.includes('w_member_social')) {
      throw new LinkedInError(
        'LinkedIn did not grant the posting permission (w_member_social). Add "Share on LinkedIn" to the app.',
        403,
      );
    }

    const member = await this.request<{
      sub: string;
      name?: string;
      email?: string;
      picture?: string;
    }>(USERINFO_URL, {
      headers: { Authorization: `Bearer ${token.access_token}` },
    });

    // one owner, one connection
    await this.accountModel.deleteMany({ memberId: { $ne: member.sub } });
    await this.accountModel.updateOne(
      { memberId: member.sub },
      {
        memberId: member.sub,
        name: member.name,
        email: member.email,
        picture: member.picture,
        accessToken: encrypt(token.access_token, this.tokenKey),
        expiresAt: new Date(Date.now() + token.expires_in * 1000),
        scopes,
      },
      { upsert: true },
    );
    this.logger.log(`LinkedIn connected: ${member.name ?? member.sub}`);
  }

  /** Revokes the token at LinkedIn (best effort) and forgets it. */
  public async disconnect(): Promise<void> {
    const account = await this.accountModel.findOne().lean();
    if (!account) return;
    try {
      await this.request(REVOKE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: this.config.getOrThrow<string>('LINKEDIN_CLIENT_ID'),
          client_secret: this.config.getOrThrow<string>(
            'LINKEDIN_CLIENT_SECRET',
          ),
          token: decrypt(account.accessToken, this.tokenKey),
        }).toString(),
      });
    } catch (err) {
      this.logger.warn(`LinkedIn revoke failed: ${(err as Error).message}`);
    }
    await this.accountModel.deleteMany({});
  }

  public async getConnection(): Promise<LinkedInConnection> {
    const configured = this.isConfigured();
    const account = await this.accountModel.findOne().lean();
    if (!account)
      return {
        configured,
        connected: false,
        expired: false,
        expiresSoon: false,
      };
    const left = account.expiresAt.getTime() - Date.now();
    return {
      configured,
      connected: true,
      expired: left <= 0,
      expiresSoon: left > 0 && left < WEEK_MS,
      name: account.name,
      email: account.email,
      picture: account.picture,
      expiresAt: account.expiresAt,
      connectedAt: account.createdAt,
    };
  }

  /*** POSTING ***/

  /** The member and a usable token, or a clear reason why not. */
  private async session(): Promise<{ author: string; token: string }> {
    if (!this.isConfigured()) {
      throw new LinkedInError(
        'LinkedIn is not set up on the server (LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET, LINKEDIN_TOKEN_KEY).',
        0,
      );
    }
    const account = await this.accountModel.findOne().lean();
    if (!account) {
      throw new LinkedInError(
        'LinkedIn is not connected. Connect it in Settings.',
        401,
        true,
      );
    }
    if (account.expiresAt.getTime() <= Date.now()) {
      throw new LinkedInError(
        'The LinkedIn connection has expired. Reconnect it in Settings.',
        401,
        true,
      );
    }
    return {
      author: `urn:li:person:${account.memberId}`,
      token: decrypt(account.accessToken, this.tokenKey),
    };
  }

  /** Uploads a picture (by its public URL) and returns its image URN, or null if that fails. */
  public async uploadImage(url: string): Promise<string | null> {
    try {
      const { author, token } = await this.session();
      const picture = await fetch(url, {
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!picture.ok) throw new Error(`cover download ${picture.status}`);
      const bytes = Buffer.from(await picture.arrayBuffer());

      const init = await this.request<{
        value: { uploadUrl: string; image: string };
      }>(`${REST_URL}/images?action=initializeUpload`, {
        method: 'POST',
        headers: this.restHeaders(token),
        body: JSON.stringify({ initializeUploadRequest: { owner: author } }),
      });
      const put = await fetch(init.value.uploadUrl, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: bytes,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!put.ok) throw new Error(`image upload ${put.status}`);
      return init.value.image;
    } catch (err) {
      // a post without a picture is still a post
      this.logger.warn(`LinkedIn image skipped: ${(err as Error).message}`);
      return null;
    }
  }

  /** Creates the post; returns its id (urn:li:share:… / urn:li:ugcPost:…) from the response header. */
  public async createPost(post: LinkedInPostRequest): Promise<string> {
    const { author, token } = await this.session();
    const content = post.article
      ? { article: post.article }
      : post.image
        ? { media: post.image }
        : undefined;

    const res = await this.send(`${REST_URL}/posts`, {
      method: 'POST',
      headers: this.restHeaders(token),
      body: JSON.stringify({
        author,
        commentary: post.commentary,
        visibility: 'PUBLIC',
        distribution: {
          feedDistribution: 'MAIN_FEED',
          targetEntities: [],
          thirdPartyDistributionChannels: [],
        },
        ...(content ? { content } : {}),
        lifecycleState: 'PUBLISHED',
        isReshareDisabledByAuthor: false,
      }),
    });
    const id = res.headers.get('x-restli-id');
    if (!id)
      throw new LinkedInError(
        'LinkedIn accepted the post but returned no id.',
        res.status,
      );
    return id;
  }

  private restHeaders(token: string): Record<string, string> {
    return {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'LinkedIn-Version':
        this.config.get<string>('LINKEDIN_API_VERSION') || '202606',
      'X-Restli-Protocol-Version': '2.0.0',
    };
  }

  /*** HTTP ***/

  private async request<T>(url: string, init: RequestInit = {}): Promise<T> {
    const res = await this.send(url, init);
    const text = await res.text();
    return (text ? JSON.parse(text) : {}) as T;
  }

  /** fetch with a timeout; LinkedIn errors become LinkedInError with a readable message. */
  private async send(url: string, init: RequestInit): Promise<Response> {
    let res: Response;
    try {
      res = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (err) {
      throw new LinkedInError(
        `Could not reach LinkedIn: ${(err as Error).message}`,
        0,
      );
    }
    if (res.ok) return res;

    const body = await res.text().catch(() => '');
    let detail = body.slice(0, 300);
    try {
      const json = JSON.parse(body) as {
        message?: string;
        error_description?: string;
      };
      detail = json.message ?? json.error_description ?? detail;
    } catch {
      // not JSON
    }
    this.logger.error(`LinkedIn ${res.status} ${url.split('?')[0]}: ${detail}`);

    if (res.status === 401) {
      throw new LinkedInError(
        'LinkedIn rejected the token. Reconnect LinkedIn in Settings.',
        401,
        true,
      );
    }
    if (res.status === 403) {
      throw new LinkedInError(
        `LinkedIn refused the request (missing permission): ${detail}`,
        403,
      );
    }
    if (res.status === 429) {
      throw new LinkedInError(
        'LinkedIn rate limit reached. Try again later.',
        429,
      );
    }
    if (res.status === 422 || res.status === 400) {
      throw new LinkedInError(
        `LinkedIn did not accept the content: ${detail}`,
        res.status,
      );
    }
    throw new LinkedInError(
      `LinkedIn error ${res.status}: ${detail}`,
      res.status,
    );
  }
}
