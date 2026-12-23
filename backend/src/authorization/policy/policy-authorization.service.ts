import { Injectable, Inject, ForbiddenException } from '@nestjs/common';
import { createMongoAbility } from '@casl/ability';
import { eq, and, isNull } from 'drizzle-orm';
import { DRIZZLE_TOKEN } from '../../database/drizzle.provider';
import type { DrizzleDB } from '../../database/drizzle.provider';
import {
  membershipRoles,
  CaslRule,
  type Role,
} from '../../database/schema/roles.schema';
import { organizationMemberships } from '../../database/schema/memberships.schema';
import { interpolateRules, buildSubject } from '../utils';

/**
 * User DTO (from request.user)
 */
export interface UserDTO {
  id: string;
  email: string;
}

/**
 * Membership with roles loaded
 */
export interface MembershipWithRoles {
  id: string;
  userId: string;
  organizationId: string;
  role: 'owner' | 'admin' | 'member'; // Legacy field
  membershipRoles?: Array<{ role: Role }>;
}

/**
 * Authorization Business Object (BO)
 */
export interface CheckPermissionParams {
  organizationId?: string;
  action: string | string[];
  subject: string;
  subjectObject?: Record<string, any>;
  fields?: string[];
}

/**
 * Policy Authorization Service
 * Core engine for CASL-based authorization
 */
@Injectable()
export class PolicyAuthorizationService {
  constructor(@Inject(DRIZZLE_TOKEN) private db: DrizzleDB) {}

  /**
   * Get aggregated rules for a membership
   *
   * Resolution:
   * 1. owner / admin membership → full control within this organization
   * 2. member → only the CASL rules of roles assigned to this membership
   *    (default deny when none are assigned)
   *
   * @returns Interpolated CASL rules
   */
  async getRulesByMembership(
    user: UserDTO,
    membership: MembershipWithRoles,
  ): Promise<CaslRule[]> {
    // Owners and admins have full control inside their own organization.
    // (Owner-only operations are additionally enforced in the services.)
    if (membership.role === 'owner') {
      return [{ action: 'manage', subject: 'all' }];
    }

    if (membership.role === 'admin') {
      return [{ action: 'manage', subject: 'all' }];
    }

    // Aggregate rules from membership_roles
    const membershipRules = await this.getMembershipRules(membership.id);

    // DEFAULT DENY: Members without explicit CASL roles have NO permissions
    // They must be assigned roles explicitly to gain any access
    const allRules = [...membershipRules];

    // If no rules, member has NO permissions (default deny)
    if (allRules.length === 0) {
      return [];
    }

    // Sort (prohibition rules last for precedence)
    const sorted = this.sortRules(allRules);

    // Interpolate templates
    const interpolated = interpolateRules(sorted, {
      user: {
        id: user.id,
        email: user.email,
      },
      membership: {
        organizationId: membership.organizationId,
      },
    });

    return interpolated;
  }

  /**
   * Check if user has permission
   *
   * @throws ForbiddenException if permission denied
   */
  async checkUserPermission(
    user: UserDTO,
    permission: CheckPermissionParams,
  ): Promise<boolean> {
    // Validate organizationId is provided
    if (!permission.organizationId) {
      throw new ForbiddenException(
        'Permission check requires organizationId parameter',
      );
    }

    // Get membership
    const membership = await this.getMembership(
      user.id,
      permission.organizationId,
    );

    if (!membership) {
      throw new ForbiddenException('You are not a member of this organization');
    }

    // Get rules
    const rules = await this.getRulesByMembership(user, membership);

    // Create CASL ability
    const ability = createMongoAbility(rules);

    // Check permission
    const { subject, subjectObject, fields } = permission;
    const actions = Array.isArray(permission.action)
      ? permission.action
      : [permission.action];

    const caslSubject = buildSubject(subject, subjectObject ?? {});

    // Check each action
    const canActions = actions.map((action) => {
      if (!fields) {
        return ability.can(action, caslSubject);
      }

      // Field-level check
      const canFields = fields.map((field) =>
        ability.can(action, caslSubject, field),
      );

      return canFields.every((value) => value === true);
    });

    // OR logic: at least one action must be allowed
    const allowed = canActions.some((value) => value === true);

    if (!allowed) {
      throw new ForbiddenException(
        `Missing required permission: ${actions.join(' or ')} on ${subject}`,
      );
    }

    return true;
  }

  /**
   * Get membership with roles eager loaded
   */
  private async getMembership(
    userId: string,
    organizationId: string,
  ): Promise<MembershipWithRoles | null> {
    const membership = await this.db.query.organizationMemberships.findFirst({
      where: and(
        eq(organizationMemberships.userId, userId),
        eq(organizationMemberships.organizationId, organizationId),
        isNull(organizationMemberships.deletedAt),
      ),
      with: {
        membershipRoles: {
          with: { role: true },
        },
      },
    });

    return membership as MembershipWithRoles | null;
  }

  /**
   * Get rules from membership roles
   */
  private async getMembershipRules(membershipId: string): Promise<CaslRule[]> {
    const membershipRoleLinks = await this.db.query.membershipRoles.findMany({
      where: eq(membershipRoles.membershipId, membershipId),
      with: { role: true },
    });

    const allRules = membershipRoleLinks.flatMap((mr) => mr.role.rules);
    return allRules;
  }

  private sortRules(rules: CaslRule[]): CaslRule[] {
    return rules.sort((a, b) => {
      if (a.inverted && !b.inverted) return 1;
      if (!a.inverted && b.inverted) return -1;
      return 0;
    });
  }
}
