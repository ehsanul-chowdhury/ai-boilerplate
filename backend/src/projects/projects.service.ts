import {
  Injectable,
  Inject,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { eq, and, isNull, sql } from 'drizzle-orm';
import { DRIZZLE_TOKEN } from '../database/drizzle.provider';
import type { DrizzleDB } from '../database/drizzle.provider';
import { projects, tasks, Project } from '../database/schema';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { PaginationDto, buildPaginatedResponse } from '../common/dto';
import { applyPaginationOptions } from '../common/utils';

/**
 * Projects Service
 * Business logic for project management with soft delete support
 */
@Injectable()
export class ProjectsService {
  constructor(@Inject(DRIZZLE_TOKEN) private db: DrizzleDB) {}

  /**
   * Create a new project
   */
  async create(
    organizationId: string,
    userId: string,
    dto: CreateProjectDto,
  ): Promise<Project> {
    const [project] = await this.db
      .insert(projects)
      .values({
        organizationId,
        name: dto.name,
        description: dto.description,
        status: dto.status || 'active',
        createdBy: userId,
      })
      .returning();

    return project;
  }

  /**
   * Get all projects for an organization
   * Excludes soft-deleted projects by default
   */
  async findAll(
    organizationId: string,
    pagination: PaginationDto,
    includeDeleted = false,
  ) {
    // Base condition: organization + not deleted
    const baseCondition = includeDeleted
      ? eq(projects.organizationId, organizationId)
      : and(
          eq(projects.organizationId, organizationId),
          isNull(projects.deletedAt),
        );

    // Count total
    const [{ count }] = await this.db
      .select({ count: sql<number>`count(*)` })
      .from(projects)
      .where(baseCondition);

    // Fetch with pagination
    const data = await this.db.query.projects.findMany({
      where: baseCondition,
      with: {
        creator: {
          columns: {
            id: true,
            fullName: true,
            avatarUrl: true,
          },
        },
      },
      ...applyPaginationOptions(pagination),
      orderBy: (projects, { desc }) => [desc(projects.createdAt)],
    });

    return buildPaginatedResponse(data, Number(count), pagination);
  }

  /**
   * Get a single project by ID
   */
  async findOne(
    id: string,
    organizationId: string,
    includeDeleted = false,
  ): Promise<Project & { taskCount: number }> {
    const condition = includeDeleted
      ? and(eq(projects.id, id), eq(projects.organizationId, organizationId))
      : and(
          eq(projects.id, id),
          eq(projects.organizationId, organizationId),
          isNull(projects.deletedAt),
        );

    const project = await this.db.query.projects.findFirst({
      where: condition,
      with: {
        creator: {
          columns: {
            id: true,
            fullName: true,
            avatarUrl: true,
          },
        },
      },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    // Count tasks (non-deleted)
    const [{ count }] = await this.db
      .select({ count: sql<number>`count(*)` })
      .from(tasks)
      .where(and(eq(tasks.projectId, id), isNull(tasks.deletedAt)));

    return {
      ...project,
      taskCount: Number(count),
    };
  }

  /**
   * Update a project
   */
  async update(
    id: string,
    organizationId: string,
    dto: UpdateProjectDto,
  ): Promise<Project> {
    // Verify project exists and belongs to org
    const existing = await this.db.query.projects.findFirst({
      where: and(
        eq(projects.id, id),
        eq(projects.organizationId, organizationId),
        isNull(projects.deletedAt),
      ),
    });

    if (!existing) {
      throw new NotFoundException('Project not found');
    }

    const [updated] = await this.db
      .update(projects)
      .set({
        ...dto,
        updatedAt: new Date(),
      })
      .where(eq(projects.id, id))
      .returning();

    return updated;
  }

  /**
   * Soft delete a project
   */
  async remove(
    id: string,
    organizationId: string,
    userId: string,
  ): Promise<{ message: string }> {
    // Verify project exists
    const existing = await this.db.query.projects.findFirst({
      where: and(
        eq(projects.id, id),
        eq(projects.organizationId, organizationId),
        isNull(projects.deletedAt),
      ),
    });

    if (!existing) {
      throw new NotFoundException('Project not found');
    }

    // Soft delete
    await this.db
      .update(projects)
      .set({
        deletedAt: new Date(),
        deletedBy: userId,
        updatedAt: new Date(),
      })
      .where(eq(projects.id, id));

    // Also soft delete all tasks in this project
    await this.db
      .update(tasks)
      .set({
        deletedAt: new Date(),
        deletedBy: userId,
        updatedAt: new Date(),
      })
      .where(and(eq(tasks.projectId, id), isNull(tasks.deletedAt)));

    return { message: 'Project deleted successfully' };
  }

  /**
   * Restore a soft-deleted project
   */
  async restore(id: string, organizationId: string): Promise<Project> {
    // Verify project exists and is deleted
    const existing = await this.db.query.projects.findFirst({
      where: and(
        eq(projects.id, id),
        eq(projects.organizationId, organizationId),
      ),
    });

    if (!existing) {
      throw new NotFoundException('Project not found');
    }

    if (!existing.deletedAt) {
      throw new ForbiddenException('Project is not deleted');
    }

    // Restore
    const [restored] = await this.db
      .update(projects)
      .set({
        deletedAt: null,
        deletedBy: null,
        updatedAt: new Date(),
      })
      .where(eq(projects.id, id))
      .returning();

    return restored;
  }

  /**
   * Hard delete a project (permanent)
   * Use with caution - typically only for staff
   */
  async hardDelete(
    id: string,
    organizationId: string,
  ): Promise<{ message: string }> {
    const existing = await this.db.query.projects.findFirst({
      where: and(
        eq(projects.id, id),
        eq(projects.organizationId, organizationId),
      ),
    });

    if (!existing) {
      throw new NotFoundException('Project not found');
    }

    // Hard delete (cascade will delete tasks)
    await this.db.delete(projects).where(eq(projects.id, id));

    return { message: 'Project permanently deleted' };
  }
}
