import { applyDecorators, createParamDecorator, ExecutionContext, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiForbiddenResponse, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { Role, ProviderType } from '../common/enums/index.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { RolesGuard } from './guards/roles.guard.js';
import { ProviderScopeGuard } from './guards/provider-scope.guard.js';
import { MustChangePasswordGuard } from './guards/must-change-password.guard.js';

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
  // Changed by Mohamed Hesham: ACC-07a-ACC-13
  mustChangePassword: boolean;
  assignedProvider?: { type: ProviderType; providerId: string };
}

export const ROLES_KEY = 'roles';
export const PROVIDER_SCOPE_KEY = 'provider_scope';
// Changed by Mohamed Hesham: ACC-07a-ACC-13
export const MUST_CHANGE_PASSWORD_EXEMPT_KEY = 'must_change_password_exempt';

export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): AuthUser => ctx.switchToHttp().getRequest().user,
);

/** Require login, and optionally one of the given roles. Usage: @Auth()  or  @Auth(Role.Admin) */
export const Auth = (...roles: Role[]) =>
  applyDecorators(
    SetMetadata(ROLES_KEY, roles),
    UseGuards(JwtAuthGuard, RolesGuard, MustChangePasswordGuard),
    ApiCookieAuth(),
    ApiUnauthorizedResponse({ description: 'Not logged in' }),
    ApiForbiddenResponse({ description: 'Role not allowed' }),
  );

/**
 * Lets a route stay reachable while the caller's mustChangePassword flag is
 * set (ACC-07a/ACC-13), instead of MustChangePasswordGuard's default 403.
 * Usage: @Auth() @AllowMustChangePassword()
 * Changed by Mohamed Hesham: ACC-07a-ACC-13
 */
export const AllowMustChangePassword = () => SetMetadata(MUST_CHANGE_PASSWORD_EXEMPT_KEY, true);

/**
 * For moderator routes like PATCH /airlines/:id : the moderator may only touch
 * the provider assigned to them. `param` = route param holding the provider id.
 * Usage: @ProviderScope(ProviderType.Airline) @Auth(Role.AirlineModerator)
 * (ProviderScope above Auth, so the login guard runs first)
 * Changed by Mohamed Hesham: FLT-01-FLT-08-FLT-09
 */
export const ProviderScope = (type: ProviderType, param = 'id', allowAdmin = false) =>
  applyDecorators(
    SetMetadata(PROVIDER_SCOPE_KEY, { type, param, allowAdmin }),
    UseGuards(ProviderScopeGuard),
  );
