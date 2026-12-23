import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { SupabaseAuthGuard } from '../../common/guards/supabase-auth.guard';
import { OrganizationGuard } from '../../common/guards/organization.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CapabilitiesService } from './capabilities.service';
import type { AuthUser } from '../../auth/strategies/supabase-jwt.strategy';

/**
 * Capabilities Controller
 *
 * Provides frontend with user permissions in boolean format
 * for UI rendering (show/hide buttons, enable/disable features)
 */
@Controller('organizations')
@UseGuards(SupabaseAuthGuard)
export class CapabilitiesController {
  constructor(private capabilitiesService: CapabilitiesService) {}

  /**
   * Get user capabilities for an organization
   *
   * Returns boolean flags for each permission:
   * - canCreateMember, canUpdateMember, etc.
   * - Used by frontend for conditional rendering
   */
  @Get(':orgId/capabilities')
  @UseGuards(OrganizationGuard)
  async getCapabilities(
    @CurrentUser() user: AuthUser,
    @Param('orgId') orgId: string,
  ) {
    const capabilities =
      await this.capabilitiesService.getOrganizationCapabilities(
        user.id,
        user.email,
        orgId,
      );

    return { capabilities };
  }
}
