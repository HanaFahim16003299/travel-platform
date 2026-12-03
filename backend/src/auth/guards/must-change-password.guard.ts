// Changed by Mohamed Hesham: ACC-07a-ACC-13
import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { MUST_CHANGE_PASSWORD_EXEMPT_KEY } from '../decorators.js';

/**
 * While a user's mustChangePassword flag is set, every @Auth() route is
 * blocked except the ones marked @AllowMustChangePassword() (currently
 * change-password and me; logout has no guard at all).
 */
@Injectable()
export class MustChangePasswordGuard implements CanActivate {
  constructor(private reflector: Reflector) {}
  canActivate(ctx: ExecutionContext): boolean {
    const exempt = this.reflector.getAllAndOverride<boolean>(MUST_CHANGE_PASSWORD_EXEMPT_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (exempt) return true;
    const { user } = ctx.switchToHttp().getRequest();
    if (user?.mustChangePassword)
      throw new ForbiddenException('You must change your password before continuing');
    return true;
  }
}
