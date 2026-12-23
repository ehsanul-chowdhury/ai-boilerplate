import {
  Injectable,
  Inject,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { eq, and, isNull, inArray } from 'drizzle-orm';
import { DRIZZLE_TOKEN } from '../../database/drizzle.provider';
import type { DrizzleDB } from '../../database/drizzle.provider';
import {
  organizationMemberships,
  MembershipRole,
  profiles,
  membershipRoles,
  roles,
} from '../../database/schema';

/**
 * Memberships Service
 * Manages organization memberships
 */
@Injectable()
export class MembershipsService {
  constructor(@Inject(DRIZZLE_TOKEN) private db: DrizzleDB) {}

  /**
   * Get all active members of an organization with profile data and CASL roles
   */
  async findAll(organizationId: string) {
    const memberships = await this.db
      .select({
        id: organizationMemberships.id,
        organizationId: organizationMemberships.organizationId,
        userId: organizationMemberships.userId,
        role: organizationMemberships.role,
        createdAt: organizationMemberships.createdAt,
        updatedAt: organizationMemberships.updatedAt,
        // Profile data
        userEmail: profiles.email,
        userFullName: profiles.fullName,
        userAvatarUrl: profiles.avatarUrl,
        userBio: profiles.bio,
      })
      .from(organizationMemberships)
      .leftJoin(profiles, eq(organizationMemberships.userId, profiles.id))
      .where(
        and(
          eq(organizationMemberships.organizationId, organizationId),
          isNull(organizationMemberships.deletedAt),
        ),
      );

    // Get CASL roles for each membership
    const membershipIds = memberships.map((m) => m.id);

    if (membershipIds.length === 0) {
      return memberships.map((m) => ({ ...m, caslRoles: [] }));
    }

    // Fetch membership roles for these specific memberships
    const allMembershipRoles = await this.db
      .select({
        membershipId: membershipRoles.membershipId,
        roleId: roles.id,
        roleLabel: roles.label,
        roleDescription: roles.description,
        roleRules: roles.rules,
      })
      .from(membershipRoles)
      .innerJoin(roles, eq(membershipRoles.roleId, roles.id))
      .where(
        and(
          inArray(membershipRoles.membershipId, membershipIds),
          isNull(roles.deletedAt),
        ),
      );

    // Group roles by membership
    const rolesByMembership = new Map<
      string,
      Array<{
        id: string;
        label: string;
        description: string | null;
        rules: any[];
      }>
    >();

    for (const mr of allMembershipRoles) {
      if (!rolesByMembership.has(mr.membershipId)) {
        rolesByMembership.set(mr.membershipId, []);
      }
      rolesByMembership.get(mr.membershipId)!.push({
        id: mr.roleId,
        label: mr.roleLabel,
        description: mr.roleDescription,
        rules: mr.roleRules as any[],
      });
    }

    // Combine memberships with their CASL roles
    return memberships.map((m) => ({
      ...m,
      caslRoles: rolesByMembership.get(m.id) || [],
    }));
  }

  /**
   * Update member role
   * Only admins and owners can update roles
   */
  async updateRole(
    organizationId: string,
    userId: string,
    newRole: MembershipRole,
    actorRole: MembershipRole,
  ) {
    // Get current membership
    const membership = await this.db.query.organizationMemberships.findFirst({
      where: and(
        eq(organizationMemberships.organizationId, organizationId),
        eq(organizationMemberships.userId, userId),
        isNull(organizationMemberships.deletedAt),
      ),
    });

    if (!membership) {
      throw new NotFoundException('Membership not found');
    }

    // Only owners may grant the owner role or change an existing owner
    if (
      (newRole === 'owner' || membership.role === 'owner') &&
      actorRole !== 'owner'
    ) {
      throw new ForbiddenException(
        'Only owners can grant or change the owner role',
      );
    }

    // Prevent demoting the last owner
    if (membership.role === 'owner' && newRole !== 'owner') {
      const ownerCount = await this.countOwners(organizationId);
      if (ownerCount <= 1) {
        throw new BadRequestException(
          'Cannot demote the last owner. Promote another member to owner first.',
        );
      }
    }

    // Update role
    const [updated] = await this.db
      .update(organizationMemberships)
      .set({
        role: newRole,
        updatedAt: new Date(),
      })
      .where(eq(organizationMemberships.id, membership.id))
      .returning();

    return updated;
  }

  /**
   * Remove a member from an organization
   * Only admins and owners can remove members
   * Owners cannot remove themselves if they're the last owner
   */
  async removeMember(
    organizationId: string,
    userId: string,
    actorRole: MembershipRole,
  ) {
    const membership = await this.db.query.organizationMemberships.findFirst({
      where: and(
        eq(organizationMemberships.organizationId, organizationId),
        eq(organizationMemberships.userId, userId),
        isNull(organizationMemberships.deletedAt),
      ),
    });

    if (!membership) {
      throw new NotFoundException('Membership not found');
    }

    // Admins cannot remove owners
    if (membership.role === 'owner' && actorRole !== 'owner') {
      throw new ForbiddenException('Only owners can remove an owner');
    }

    // Prevent removing the last owner
    if (membership.role === 'owner') {
      const ownerCount = await this.countOwners(organizationId);
      if (ownerCount <= 1) {
        throw new BadRequestException(
          'Cannot remove the last owner. Transfer ownership first.',
        );
      }
    }

    // Remove membership
    await this.db
      .delete(organizationMemberships)
      .where(eq(organizationMemberships.id, membership.id));

    return { message: 'Member removed successfully' };
  }

  /**
   * Count number of owners in an organization
   */
  private async countOwners(organizationId: string): Promise<number> {
    const owners = await this.db.query.organizationMemberships.findMany({
      where: and(
        eq(organizationMemberships.organizationId, organizationId),
        eq(organizationMemberships.role, 'owner'),
        isNull(organizationMemberships.deletedAt),
      ),
    });

    return owners.length;
  }
}
