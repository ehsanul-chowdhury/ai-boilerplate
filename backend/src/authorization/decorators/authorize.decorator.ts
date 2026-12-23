import { createParamDecorator, ExecutionContext, Type } from '@nestjs/common';
import { ModuleRef, ContextIdFactory } from '@nestjs/core';
import { PolicyHandler } from '../policies/policy-handler.interface';

/**
 * Authorize function type
 */
export type AuthorizeFunc<TResource = any> = (
  resource: TResource,
) => Promise<void>;

/**
 * @Authorize() Decorator
 *
 * Injects an authorize() function into controller method
 * that validates permissions using a PolicyHandler
 *
 * @example
 * async listMembers(
 *   @Authorize(OrganizationRolePolicy) authorize: AuthorizeFunc,
 * ) {
 *   await authorize({
 *     organizationId: 'abc',
 *     action: 'list',
 *     subject: 'Organization:Member'
 *   });
 * }
 */
export const Authorize = <TResource = any>(
  PolicyClass: Type<PolicyHandler<TResource>>,
) => {
  return createParamDecorator(
    async (
      data: unknown,
      ctx: ExecutionContext,
    ): Promise<AuthorizeFunc<TResource>> => {
      return async (resource: TResource) => {
        const request = ctx.switchToHttp().getRequest();
        const user = request.user;

        if (!user) {
          throw new Error(
            'User not authenticated. Use SupabaseAuthGuard first.',
          );
        }

        // Get policy instance from DI container
        const moduleRef = request['moduleRef'] as ModuleRef;
        if (!moduleRef) {
          throw new Error(
            'ModuleRef not available. Ensure APP_INTERCEPTOR is configured.',
          );
        }

        const contextId = ContextIdFactory.getByRequest(request);
        const policy = await moduleRef.resolve<PolicyHandler<TResource>>(
          PolicyClass,
          contextId,
        );

        // Check permission
        const allowed = await policy.isAllowed(user, resource);

        if (!allowed) {
          throw new Error('Permission denied');
        }
      };
    },
  )();
};
