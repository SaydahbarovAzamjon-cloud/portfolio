import { Controller, Get, Logger, Query, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import { timingSafeEqual } from 'node:crypto';
import { UserRole } from '../../libs/enums/user.enum';
import type { AuthRequest } from '../../libs/types/auth';
import { AuthService } from '../auth/auth.service';
import { LinkedInError, LinkedInService } from './linkedin.service';

const STATE_COOKIE = 'linkedin_oauth_state';
const STATE_TTL_MS = 10 * 60 * 1000;

/**
 * LinkedIn OAuth 2.0 (browser redirects, so plain HTTP, not GraphQL).
 *   GET /linkedin/connect  → admin only → LinkedIn consent page
 *   GET /linkedin/callback → checks `state` (CSRF) → saves the connection → back to admin Settings
 * The `state` lives in an httpOnly cookie scoped to /linkedin and is used once.
 */
@Controller('linkedin')
export class LinkedInController {
  private readonly logger = new Logger(LinkedInController.name);

  constructor(
    private readonly config: ConfigService,
    private readonly authService: AuthService,
    private readonly linkedin: LinkedInService,
  ) {}

  @Get('connect')
  public async connect(
    @Req() req: AuthRequest,
    @Res() res: Response,
  ): Promise<void> {
    if (!(await this.isAdmin(req))) return this.toLogin(res);
    if (!this.linkedin.isConfigured()) return this.back(res, 'not-configured');

    const { state, url } = this.linkedin.createAuthorization();
    res.cookie(STATE_COOKIE, state, this.stateCookie());
    res.redirect(url);
  }

  @Get('callback')
  public async callback(
    @Req() req: AuthRequest,
    @Res() res: Response,
    @Query('code') code?: string,
    @Query('state') state?: string,
    @Query('error') error?: string,
  ): Promise<void> {
    const expected = req.cookies?.[STATE_COOKIE];
    res.clearCookie(STATE_COOKIE, this.stateCookie());

    if (!(await this.isAdmin(req))) return this.toLogin(res);
    // the admin pressed "Cancel" on LinkedIn
    if (error) return this.back(res, 'denied');
    if (!code || !state || !expected || !this.same(state, expected)) {
      this.logger.warn('LinkedIn callback with a missing or wrong state');
      return this.back(res, 'invalid-state');
    }

    try {
      await this.linkedin.completeAuthorization(code);
      this.back(res, 'connected');
    } catch (err) {
      this.logger.error(`LinkedIn connect failed: ${(err as Error).message}`);
      this.back(
        res,
        err instanceof LinkedInError && err.status === 403
          ? 'no-permission'
          : 'failed',
      );
    }
  }

  private async isAdmin(req: AuthRequest): Promise<boolean> {
    const user = await this.authService.authenticate(req);
    return user?.role === UserRole.ADMIN;
  }

  private same(a: string, b: string): boolean {
    const left = Buffer.from(a);
    const right = Buffer.from(b);
    return left.length === right.length && timingSafeEqual(left, right);
  }

  private stateCookie() {
    return {
      httpOnly: true,
      secure: this.config.get<string>('NODE_ENV') === 'production',
      // "lax": the cookie still comes back on LinkedIn's top-level redirect to the callback
      sameSite: 'lax' as const,
      path: '/linkedin',
      maxAge: STATE_TTL_MS,
    };
  }

  private get frontend(): string {
    return this.config.getOrThrow<string>('FRONTEND_URL').replace(/\/$/, '');
  }

  private back(res: Response, result: string): void {
    res.redirect(`${this.frontend}/admin/settings?linkedin=${result}`);
  }

  private toLogin(res: Response): void {
    res.redirect(
      `${this.frontend}/admin/login?next=${encodeURIComponent('/admin/settings')}`,
    );
  }
}
