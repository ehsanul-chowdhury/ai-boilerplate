import {
  Injectable,
  Inject,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { eq, and, sql, inArray, isNull } from 'drizzle-orm';
import { DRIZZLE_TOKEN } from '../database/drizzle.provider';
import type { DrizzleDB } from '../database/drizzle.provider';
import { organizations, organizationMemberships } from '../database/schema';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { PaginationDto, buildPaginatedResponse } from '../common/dto';
import { applyPaginationOptions } from '../common/utils';

/**
 * Organizations Service
 * Business logic for organizations management
 */
@Injectable()
export class OrganizationsService {
  constructor(@Inject(DRIZZLE_TOKEN) private db: DrizzleDB) {}

  /**
   * Create a new organization
   * Automatically adds creator as owner
   */
  async create(userId: string, dto: CreateOrganizationDto) {
    // Check if slug is already taken
    const existing = await this.db.query.organizations.findFirst({
      where: eq(organizations.slug, dto.slug),
    });

    if (existing) {
      throw new ConflictException('Organization slug already exists');
    }

    // Create organization
    const [org] = await this.db
      .insert(organizations)
      .values({
        slug: dto.slug,
        name: dto.name,
        logoUrl: dto.logoUrl,
        metadata: dto.metadata || {},
      })
      .returning();

    // Add creator as owner
    await this.db.insert(organizationMemberships).values({
      organizationId: org.id,
      userId: userId,
      role: 'owner',
    });

    return org;
  }

  /**
   * Get all organizations where user is a member
   * With pagination support
   * Excludes soft-deleted organizations and memberships
   */
  async findAllByUser(userId: string, pagination: PaginationDto) {
    // 1. Get all active memberships (to get org IDs + roles)
    const memberships = await this.db.query.organizationMemberships.findMany({
      where: and(
        eq(organizationMemberships.userId, userId),
        isNull(organizationMemberships.deletedAt),
      ),
    });

    const orgIds = memberships.map((m) => m.organizationId);
    if (orgIds.length === 0) {
      return buildPaginatedResponse([], 0, pagination);
    }

    // 2. Count total organizations (non-deleted)
    const [{ count }] = await this.db
      .select({ count: sql<number>`count(*)` })
      .from(organizations)
      .where(
        and(inArray(organizations.id, orgIds), isNull(organizations.deletedAt)),
      );

    // 3. Fetch organizations with pagination (non-deleted)
    const orgs = await this.db.query.organizations.findMany({
      where: and(
        inArray(organizations.id, orgIds),
        isNull(organizations.deletedAt),
      ),
      ...applyPaginationOptions(pagination),
    });

    // 4. Attach role to each organization
    const data = orgs.map((org) => {
      const membership = memberships.find((m) => m.organizationId === org.id);
      return {
        ...org,
        role: membership?.role,
      };
    });

    // 5. Return paginated response
    return buildPaginatedResponse(data, Number(count), pagination);
  }

  /**
   * Get organization by ID
   * Excludes soft-deleted organizations
   */
  async findOne(id: string) {
    const org = await this.db.query.organizations.findFirst({
      where: and(eq(organizations.id, id), isNull(organizations.deletedAt)),
    });

    if (!org) {
      throw new NotFoundException('Organization not found');
    }

    return org;
  }

  /**
   * Get organization by slug
   * Excludes soft-deleted organizations
   */
  async findBySlug(slug: string) {
    const org = await this.db.query.organizations.findFirst({
      where: and(eq(organizations.slug, slug), isNull(organizations.deletedAt)),
    });

    if (!org) {
      throw new NotFoundException('Organization not found');
    }

    return org;
  }

  /**
   * Update organization
   * Only owners can update
   */
  async update(id: string, userId: string, dto: UpdateOrganizationDto) {
    // Verify user is owner
    const membership = await this.db.query.organizationMemberships.findFirst({
      where: and(
        eq(organizationMemberships.organizationId, id),
        eq(organizationMemberships.userId, userId),
      ),
    });

    if (!membership || membership.role !== 'owner') {
      throw new ForbiddenException('Only owners can update the organization');
    }

    // Update organization
    const [updated] = await this.db
      .update(organizations)
      .set({
        ...dto,
        updatedAt: new Date(),
      })
      .where(eq(organizations.id, id))
      .returning();

    if (!updated) {
      throw new NotFoundException('Organization not found');
    }

    return updated;
  }

  /**
   * Soft delete organization
   * Only owners can delete
   */
  async remove(id: string, userId: string) {
    // Verify user is owner
    const membership = await this.db.query.organizationMemberships.findFirst({
      where: and(
        eq(organizationMemberships.organizationId, id),
        eq(organizationMemberships.userId, userId),
        isNull(organizationMemberships.deletedAt),
      ),
    });

    if (!membership || membership.role !== 'owner') {
      throw new ForbiddenException('Only owners can delete the organization');
    }

    // Soft delete organization
    await this.db
      .update(organizations)
      .set({
        deletedAt: new Date(),
        deletedBy: userId,
        updatedAt: new Date(),
      })
      .where(eq(organizations.id, id));

    return { message: 'Organization deleted successfully' };
  }

  /**
   * Check if user is member of organization
   * Excludes soft-deleted memberships
   */
  async isMember(organizationId: string, userId: string): Promise<boolean> {
    const membership = await this.db.query.organizationMemberships.findFirst({
      where: and(
        eq(organizationMemberships.organizationId, organizationId),
        eq(organizationMemberships.userId, userId),
        isNull(organizationMemberships.deletedAt),
      ),
    });

    return !!membership;
  }
}
