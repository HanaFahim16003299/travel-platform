import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from '../../users/schemas/user.schema.js';
import { AccountStatus } from '../../common/enums/index.js';
// Added by Mohamed Hesham: ACC-06, ACC-19
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  readSession,
  setSessionCookies,
  signSession,
} from '../session.js';

export const COOKIE_NAME = ACCESS_COOKIE;

// Added by Mohamed Hesham: ACC-19
export const hasSessionCookie = (cookies?: Record<string, string | undefined>) =>
  !!(cookies?.[ACCESS_COOKIE] || cookies?.[REFRESH_COOKIE]);

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private jwt: JwtService, @InjectModel(User.name) private users: Model<User>) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    // Changed by Mohamed Hesham: ACC-06, ACC-19 - access token, else refresh token.
    if (!hasSessionCookie(req.cookies)) throw new UnauthorizedException('Authentication required');
    const payload = await readSession(this.jwt, req.cookies); // also enforces session expiry
    if (!payload) throw new UnauthorizedException('Session expired or invalid');

    // Load from DB each request so suspension / logout / password change take effect immediately.
    const user = await this.users.findById(payload.sub).lean();
    if (!user || user.tokenVersion !== payload.tv) throw new UnauthorizedException('Session expired or invalid');
    if (user.status === AccountStatus.Suspended) throw new UnauthorizedException('Account suspended');
    if (user.status === AccountStatus.Deactivated) throw new UnauthorizedException('Account deactivated');

    req.user = {
      id: String(user._id),
      email: user.email,
      role: user.role,
      mustChangePassword: user.mustChangePassword, // Changed by Mohamed Hesham: ACC-07a-ACC-13
      assignedProvider: user.assignedProvider
        ? { type: user.assignedProvider.type, providerId: String(user.assignedProvider.providerId) }
        : undefined,
    };
    // Added by Mohamed Hesham: ACC-06 - every authenticated request restarts the idle timeout.
    setSessionCookies(
      ctx.switchToHttp().getResponse(),
      signSession(this.jwt, { sub: String(user._id), role: user.role, tv: user.tokenVersion }),
    );
    return true;
  }
}
