import { Injectable, Inject } from '@nestjs/common';
import { eq, and } from 'drizzle-orm';
import { DRIZZLE_TOKEN } from '../database/drizzle.provider';
import type { DrizzleDB } from '../database/drizzle.provider';
import { featureFlags, planFeatures } from '../database/schema';

@Injectable()
export class FeatureFlagsService {
  constructor(@Inject(DRIZZLE_TOKEN) private db: DrizzleDB) {}

  /**
   * Check if a feature flag is globally enabled
   */
  async isFeatureEnabled(featureSlug: string): Promise<boolean> {
    const [feature] = await this.db
      .select()
      .from(featureFlags)
      .where(eq(featureFlags.slug, featureSlug))
      .limit(1);

    if (!feature) return false;

    // Simple on/off (rollout percentage can be used later for gradual rollouts)
    return feature.enabled ?? false;
  }

  /**
   * Check if a plan has access to a specific feature
   */
  async hasAccessToFeature(
    planSlug: string,
    featureSlug: string,
  ): Promise<boolean> {
    const [planFeature] = await this.db
      .select()
      .from(planFeatures)
      .where(
        and(
          eq(planFeatures.planSlug, planSlug),
          eq(planFeatures.featureSlug, featureSlug),
        ),
      )
      .limit(1);

    // Feature exists for this plan
    return !!planFeature;
  }

  /**
   * Get the limit value for a feature in a specific plan
   * Returns null if unlimited, number if limited, undefined if feature not available
   */
  async getFeatureLimit(
    planSlug: string,
    featureSlug: string,
  ): Promise<number | null | undefined> {
    const [planFeature] = await this.db
      .select()
      .from(planFeatures)
      .where(
        and(
          eq(planFeatures.planSlug, planSlug),
          eq(planFeatures.featureSlug, featureSlug),
        ),
      )
      .limit(1);

    if (!planFeature) return undefined; // Feature not available for this plan
    return planFeature.limitValue; // NULL = unlimited, number = limited
  }

  /**
   * List all features available for a plan
   */
  async getPlanFeatures(planSlug: string) {
    return this.db
      .select()
      .from(planFeatures)
      .where(eq(planFeatures.planSlug, planSlug));
  }

  /**
   * List all enabled feature flags
   */
  async getEnabledFeatures() {
    return this.db
      .select()
      .from(featureFlags)
      .where(eq(featureFlags.enabled, true));
  }
}
