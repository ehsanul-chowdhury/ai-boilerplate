import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { SupabaseAuthGuard } from '../common/guards/supabase-auth.guard';
import { FeatureFlagsService } from './feature-flags.service';

/**
 * Read-only feature flag endpoints for authenticated users.
 *
 * To gate your own endpoints by plan or feature, use:
 *   @UseGuards(SupabaseAuthGuard, OrganizationGuard, PlanAccessGuard)
 *   @RequiresPlan('pro') / @RequiresFeature('some-feature')
 */
@Controller('feature-flags')
@UseGuards(SupabaseAuthGuard)
export class FeatureFlagsController {
  constructor(private readonly featureFlagsService: FeatureFlagsService) {}

  /** Globally enabled feature flags */
  @Get('enabled')
  async listEnabledFeatures() {
    const features = await this.featureFlagsService.getEnabledFeatures();
    return { features };
  }

  /** Features included in a plan */
  @Get('plans/:planSlug/features')
  async getPlanFeatures(@Param('planSlug') planSlug: string) {
    const features = await this.featureFlagsService.getPlanFeatures(planSlug);
    return { plan: planSlug, features };
  }
}
