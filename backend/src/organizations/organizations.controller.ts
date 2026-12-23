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
import { OrganizationsService } from './organizations.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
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
 * Organizations Controller
 * Manages organizations CRUD operations
 */
@Controller('organizations')
@UseGuards(SupabaseAuthGuard)
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  /**
   * Create a new organization
   * User becomes owner automatically
   */
  @Post()
  async create(
    @CurrentUser() user: AuthUser,
    @Body() createDto: CreateOrganizationDto,
  ) {
    return this.organizationsService.create(user.id, createDto);
  }

  /**
   * Get all organizations where user is a member
   * Supports pagination via query params
   */
  @Get()
  async findAll(
    @CurrentUser() user: AuthUser,
    @Query() pagination: PaginationDto,
  ) {
    return this.organizationsService.findAllByUser(user.id, pagination);
  }

  /**
   * Get organization by ID
   * User must be a member
   */
  @Get(':orgId')
  @UseGuards(OrganizationGuard)
  async findOne(@Param('orgId') orgId: string) {
    return this.organizationsService.findOne(orgId);
  }

  /**
   * Update organization
   * Requires: update permission on Organization:Settings
   */
  @Patch(':orgId')
  @UseGuards(OrganizationGuard)
  async update(
    @Authorize(OrganizationRolePolicy) authorize: AuthorizeFunc,
    @Param('orgId') orgId: string,
    @CurrentUser() user: AuthUser,
    @Body() updateDto: UpdateOrganizationDto,
  ) {
    // Authorize action
    await authorize({
      organizationId: orgId,
      action: ACTION.UPDATE,
      subject: SUBJECT.ORGANIZATION_SETTINGS,
    });

    return this.organizationsService.update(orgId, user.id, updateDto);
  }

  /**
   * Delete organization
   * Requires: delete permission on Organization
   */
  @Delete(':orgId')
  @UseGuards(OrganizationGuard)
  async remove(
    @Authorize(OrganizationRolePolicy) authorize: AuthorizeFunc,
    @Param('orgId') orgId: string,
    @CurrentUser() user: AuthUser,
  ) {
    // Authorize action
    await authorize({
      organizationId: orgId,
      action: ACTION.DELETE,
      subject: SUBJECT.ORGANIZATION,
    });

    return this.organizationsService.remove(orgId, user.id);
  }
}
