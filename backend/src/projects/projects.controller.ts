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
import { ProjectsService } from './projects.service';
import { CreateProjectDto, UpdateProjectDto } from './dto';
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
 * Projects Controller
 * CRUD operations for projects with CASL authorization
 */
@Controller('organizations/:orgId/projects')
@UseGuards(SupabaseAuthGuard, OrganizationGuard)
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  /**
   * Create a new project
   * Requires: create permission on Project
   */
  @Post()
  async create(
    @Authorize(OrganizationRolePolicy) authorize: AuthorizeFunc,
    @Param('orgId') orgId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateProjectDto,
  ) {
    await authorize({
      organizationId: orgId,
      action: ACTION.CREATE,
      subject: SUBJECT.PROJECT,
    });

    return this.projectsService.create(orgId, user.id, dto);
  }

  /**
   * List all projects in organization
   * Requires: list permission on Project
   */
  @Get()
  async findAll(
    @Authorize(OrganizationRolePolicy) authorize: AuthorizeFunc,
    @Param('orgId') orgId: string,
    @Query() pagination: PaginationDto,
    @Query('includeDeleted') includeDeleted?: string,
  ) {
    await authorize({
      organizationId: orgId,
      action: ACTION.LIST,
      subject: SUBJECT.PROJECT,
    });

    return this.projectsService.findAll(
      orgId,
      pagination,
      includeDeleted === 'true',
    );
  }

  /**
   * Get a single project
   * Requires: read permission on Project
   */
  @Get(':id')
  async findOne(
    @Authorize(OrganizationRolePolicy) authorize: AuthorizeFunc,
    @Param('orgId') orgId: string,
    @Param('id') id: string,
    @Query('includeDeleted') includeDeleted?: string,
  ) {
    await authorize({
      organizationId: orgId,
      action: ACTION.READ,
      subject: SUBJECT.PROJECT,
    });

    return this.projectsService.findOne(id, orgId, includeDeleted === 'true');
  }

  /**
   * Update a project
   * Requires: update permission on Project
   */
  @Patch(':id')
  async update(
    @Authorize(OrganizationRolePolicy) authorize: AuthorizeFunc,
    @Param('orgId') orgId: string,
    @Param('id') id: string,
    @Body() dto: UpdateProjectDto,
  ) {
    await authorize({
      organizationId: orgId,
      action: ACTION.UPDATE,
      subject: SUBJECT.PROJECT,
    });

    return this.projectsService.update(id, orgId, dto);
  }

  /**
   * Soft delete a project
   * Requires: delete permission on Project
   */
  @Delete(':id')
  async remove(
    @Authorize(OrganizationRolePolicy) authorize: AuthorizeFunc,
    @Param('orgId') orgId: string,
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
  ) {
    await authorize({
      organizationId: orgId,
      action: ACTION.DELETE,
      subject: SUBJECT.PROJECT,
    });

    return this.projectsService.remove(id, orgId, user.id);
  }

  /**
   * Restore a soft-deleted project
   * Requires: update permission on Project
   */
  @Post(':id/restore')
  async restore(
    @Authorize(OrganizationRolePolicy) authorize: AuthorizeFunc,
    @Param('orgId') orgId: string,
    @Param('id') id: string,
  ) {
    await authorize({
      organizationId: orgId,
      action: ACTION.UPDATE,
      subject: SUBJECT.PROJECT,
    });

    return this.projectsService.restore(id, orgId);
  }
}
