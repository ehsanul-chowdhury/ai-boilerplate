import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { TasksService } from './tasks.service';
import { CreateTaskDto, UpdateTaskDto } from './dto';
import { PaginationDto } from '../common/dto';
import { SupabaseAuthGuard } from '../common/guards/supabase-auth.guard';
import { OrganizationGuard } from '../common/guards/organization.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Authorize } from '../authorization/decorators/authorize.decorator';
import type { AuthorizeFunc } from '../authorization/decorators/authorize.decorator';
import { OrganizationRolePolicy } from '../authorization/policies/organization-role.policy';
import { ACTION, SUBJECT } from '../authorization/subjects/constants';
import type { AuthUser } from '../auth/strategies/supabase-jwt.strategy';

/**
 * Tasks Controller
 * CRUD operations for tasks within projects
 */
@Controller('organizations/:orgId/projects/:projectId/tasks')
@UseGuards(SupabaseAuthGuard, OrganizationGuard)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  /**
   * Create a new task
   * Requires: create permission on Project:Task
   */
  @Post()
  async create(
    @Authorize(OrganizationRolePolicy) authorize: AuthorizeFunc,
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateTaskDto,
  ) {
    await authorize({
      organizationId: orgId,
      action: ACTION.CREATE,
      subject: SUBJECT.TASK,
    });

    return this.tasksService.create(projectId, orgId, user.id, dto);
  }

  /**
   * List all tasks in a project
   * Requires: list permission on Project:Task
   */
  @Get()
  async findAll(
    @Authorize(OrganizationRolePolicy) authorize: AuthorizeFunc,
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Query() pagination: PaginationDto,
    @Query('includeDeleted') includeDeleted?: string,
  ) {
    await authorize({
      organizationId: orgId,
      action: ACTION.LIST,
      subject: SUBJECT.TASK,
    });

    return this.tasksService.findAllByProject(
      projectId,
      orgId,
      pagination,
      includeDeleted === 'true',
    );
  }

  /**
   * Get a single task
   * Requires: read permission on Project:Task
   */
  @Get(':id')
  async findOne(
    @Authorize(OrganizationRolePolicy) authorize: AuthorizeFunc,
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Param('id') id: string,
    @Query('includeDeleted') includeDeleted?: string,
  ) {
    await authorize({
      organizationId: orgId,
      action: ACTION.READ,
      subject: SUBJECT.TASK,
    });

    return this.tasksService.findOne(
      id,
      projectId,
      orgId,
      includeDeleted === 'true',
    );
  }

  /**
   * Update a task
   * Requires: update permission on Project:Task
   * Note: For condition-based auth (own tasks only), additional check needed
   */
  @Patch(':id')
  async update(
    @Authorize(OrganizationRolePolicy) authorize: AuthorizeFunc,
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateTaskDto,
  ) {
    // Get task to check conditions
    const task = await this.tasksService.getTaskForAuth(id);

    await authorize({
      organizationId: orgId,
      action: ACTION.UPDATE,
      subject: SUBJECT.TASK,
      // Pass task data for condition-based authorization
      subjectData: task
        ? { createdBy: task.createdBy, assignedTo: task.assignedTo }
        : undefined,
    });

    return this.tasksService.update(id, projectId, orgId, dto);
  }

  /**
   * Soft delete a task
   * Requires: delete permission on Project:Task
   */
  @Delete(':id')
  async remove(
    @Authorize(OrganizationRolePolicy) authorize: AuthorizeFunc,
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
  ) {
    // Get task to check conditions
    const task = await this.tasksService.getTaskForAuth(id);

    await authorize({
      organizationId: orgId,
      action: ACTION.DELETE,
      subject: SUBJECT.TASK,
      subjectData: task ? { createdBy: task.createdBy } : undefined,
    });

    return this.tasksService.remove(id, projectId, orgId, user.id);
  }

  /**
   * Restore a soft-deleted task
   * Requires: update permission on Project:Task
   */
  @Post(':id/restore')
  async restore(
    @Authorize(OrganizationRolePolicy) authorize: AuthorizeFunc,
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Param('id') id: string,
  ) {
    await authorize({
      organizationId: orgId,
      action: ACTION.UPDATE,
      subject: SUBJECT.TASK,
    });

    return this.tasksService.restore(id, projectId, orgId);
  }
}
