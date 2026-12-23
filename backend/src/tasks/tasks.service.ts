import {
  Injectable,
  Inject,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { eq, and, isNull, sql } from 'drizzle-orm';
import { DRIZZLE_TOKEN } from '../database/drizzle.provider';
import type { DrizzleDB } from '../database/drizzle.provider';
import { tasks, projects, Task } from '../database/schema';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { PaginationDto, buildPaginatedResponse } from '../common/dto';
import { applyPaginationOptions } from '../common/utils';

/**
 * Tasks Service
 * Business logic for task management with soft delete support
 */
@Injectable()
export class TasksService {
  constructor(@Inject(DRIZZLE_TOKEN) private db: DrizzleDB) {}

  /**
   * Verify project exists and belongs to organization
   */
  private async verifyProject(projectId: string, organizationId: string) {
    const project = await this.db.query.projects.findFirst({
      where: and(
        eq(projects.id, projectId),
        eq(projects.organizationId, organizationId),
        isNull(projects.deletedAt),
      ),
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    return project;
  }

  /**
   * Create a new task
   */
  async create(
    projectId: string,
    organizationId: string,
    userId: string,
    dto: CreateTaskDto,
  ): Promise<Task> {
    await this.verifyProject(projectId, organizationId);

    const [task] = await this.db
      .insert(tasks)
      .values({
        projectId,
        title: dto.title,
        description: dto.description,
        status: dto.status || 'todo',
        priority: dto.priority || 'medium',
        assignedTo: dto.assignedTo,
        createdBy: userId,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
      })
      .returning();

    return task;
  }

  /**
   * Get all tasks for a project
   * Excludes soft-deleted tasks by default
   */
  async findAllByProject(
    projectId: string,
    organizationId: string,
    pagination: PaginationDto,
    includeDeleted = false,
  ) {
    await this.verifyProject(projectId, organizationId);

    const baseCondition = includeDeleted
      ? eq(tasks.projectId, projectId)
      : and(eq(tasks.projectId, projectId), isNull(tasks.deletedAt));

    // Count total
    const [{ count }] = await this.db
      .select({ count: sql<number>`count(*)` })
      .from(tasks)
      .where(baseCondition);

    // Fetch with pagination
    const data = await this.db.query.tasks.findMany({
      where: baseCondition,
      with: {
        assignee: {
          columns: {
            id: true,
            fullName: true,
            avatarUrl: true,
          },
        },
        creator: {
          columns: {
            id: true,
            fullName: true,
            avatarUrl: true,
          },
        },
      },
      ...applyPaginationOptions(pagination),
      orderBy: (tasks, { asc, desc }) => [
        asc(tasks.status),
        desc(tasks.priority),
        desc(tasks.createdAt),
      ],
    });

    return buildPaginatedResponse(data, Number(count), pagination);
  }

  /**
   * Get a single task by ID
   */
  async findOne(
    id: string,
    projectId: string,
    organizationId: string,
    includeDeleted = false,
  ): Promise<Task> {
    await this.verifyProject(projectId, organizationId);

    const condition = includeDeleted
      ? and(eq(tasks.id, id), eq(tasks.projectId, projectId))
      : and(
          eq(tasks.id, id),
          eq(tasks.projectId, projectId),
          isNull(tasks.deletedAt),
        );

    const task = await this.db.query.tasks.findFirst({
      where: condition,
      with: {
        assignee: {
          columns: {
            id: true,
            fullName: true,
            avatarUrl: true,
          },
        },
        creator: {
          columns: {
            id: true,
            fullName: true,
            avatarUrl: true,
          },
        },
        project: {
          columns: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    return task;
  }

  /**
   * Update a task
   */
  async update(
    id: string,
    projectId: string,
    organizationId: string,
    dto: UpdateTaskDto,
  ): Promise<Task> {
    await this.verifyProject(projectId, organizationId);

    const existing = await this.db.query.tasks.findFirst({
      where: and(
        eq(tasks.id, id),
        eq(tasks.projectId, projectId),
        isNull(tasks.deletedAt),
      ),
    });

    if (!existing) {
      throw new NotFoundException('Task not found');
    }

    const updateData: Record<string, unknown> = {
      updatedAt: new Date(),
    };

    if (dto.title !== undefined) updateData.title = dto.title;
    if (dto.description !== undefined) updateData.description = dto.description;
    if (dto.status !== undefined) updateData.status = dto.status;
    if (dto.priority !== undefined) updateData.priority = dto.priority;
    if (dto.assignedTo !== undefined) updateData.assignedTo = dto.assignedTo;
    if (dto.dueDate !== undefined) {
      updateData.dueDate = dto.dueDate ? new Date(dto.dueDate) : null;
    }

    const [updated] = await this.db
      .update(tasks)
      .set(updateData)
      .where(eq(tasks.id, id))
      .returning();

    return updated;
  }

  /**
   * Soft delete a task
   */
  async remove(
    id: string,
    projectId: string,
    organizationId: string,
    userId: string,
  ): Promise<{ message: string }> {
    await this.verifyProject(projectId, organizationId);

    const existing = await this.db.query.tasks.findFirst({
      where: and(
        eq(tasks.id, id),
        eq(tasks.projectId, projectId),
        isNull(tasks.deletedAt),
      ),
    });

    if (!existing) {
      throw new NotFoundException('Task not found');
    }

    await this.db
      .update(tasks)
      .set({
        deletedAt: new Date(),
        deletedBy: userId,
        updatedAt: new Date(),
      })
      .where(eq(tasks.id, id));

    return { message: 'Task deleted successfully' };
  }

  /**
   * Restore a soft-deleted task
   */
  async restore(
    id: string,
    projectId: string,
    organizationId: string,
  ): Promise<Task> {
    await this.verifyProject(projectId, organizationId);

    const existing = await this.db.query.tasks.findFirst({
      where: and(eq(tasks.id, id), eq(tasks.projectId, projectId)),
    });

    if (!existing) {
      throw new NotFoundException('Task not found');
    }

    if (!existing.deletedAt) {
      throw new ForbiddenException('Task is not deleted');
    }

    const [restored] = await this.db
      .update(tasks)
      .set({
        deletedAt: null,
        deletedBy: null,
        updatedAt: new Date(),
      })
      .where(eq(tasks.id, id))
      .returning();

    return restored;
  }

  /**
   * Get task for authorization check
   * Returns task with createdBy and assignedTo for CASL conditions
   */
  async getTaskForAuth(id: string): Promise<Task | null> {
    const task = await this.db.query.tasks.findFirst({
      where: eq(tasks.id, id),
    });
    return task ?? null;
  }
}
