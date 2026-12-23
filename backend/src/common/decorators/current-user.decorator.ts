import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthUser } from '../../auth/strategies/supabase-jwt.strategy';

/**
 * Current User Decorator
 * Extracts the authenticated user from request
 *
 * Usage:
 * @Get('profile')
 * @UseGuards(SupabaseAuthGuard)
 * getProfile(@CurrentUser() user: AuthUser) {
 *   return { userId: user.id, email: user.email };
 * }
 */
export const CurrentUser = createParamDecorator(
  (
    data: keyof AuthUser | undefined,
    ctx: ExecutionContext,
  ): AuthUser | string => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user as AuthUser;
    return data ? user[data] : user;
  },
);
