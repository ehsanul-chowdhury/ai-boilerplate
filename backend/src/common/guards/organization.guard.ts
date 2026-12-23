import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
} from '@nestjs/common';
import { eq, and, isNull } from 'drizzle-orm';
import { DRIZZLE_TOKEN } from '../../database/drizzle.provider';
import type { DrizzleDB } from '../../database/drizzle.provider';
import { organizationMemberships } from '../../database/schema';

/**
 * Organization Guard
 *
 * Ensures the authenticated user is an active member of the organization
 * referenced by the route (`:orgId` / `:organizationId`).
 *
 * There are no bypasses: every request must be backed by a real membership.
 * The membership (with its CASL roles) is attached to `request.membership`.
 */
@Injectable()
export class OrganizationGuard implements CanActivate {
  constructor(@Inject(DRIZZLE_TOKEN) private readonly db: DrizzleDB) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user?.id) {
      throw new ForbiddenException('User not authenticated');
    }

    // Only trust route params. Reading the org id from the request body would
    // let a caller authorize against one org while acting on another.
    const organizationId: string | undefined =
      request.params?.orgId ?? request.params?.organizationId;

    if (!organizationId) {
      throw new ForbiddenException('Organization ID missing from route');
    }

    const membership = await this.db.query.organizationMemberships.findFirst({
      where: and(
        eq(organizationMemberships.organizationId, organizationId),
        eq(organizationMemberships.userId, user.id),
        isNull(organizationMemberships.deletedAt),
      ),
      with: {
        membershipRoles: {
          with: {
            role: true,
          },
        },
      },
    });

    if (!membership) {
      throw new ForbiddenException('You are not a member of this organization');
    }

    request.membership = membership;
    return true;
  }
}
