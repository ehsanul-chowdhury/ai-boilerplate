import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { REQUIRES_PLAN_KEY } from '../decorators/requires-plan.decorator';
import { REQUIRES_FEATURE_KEY } from '../decorators/requires-feature.decorator';
import { FeatureFlagsService } from '../feature-flags.service';
import { DRIZZLE_TOKEN } from '../../database/drizzle.provider';
import type { DrizzleDB } from '../../database/drizzle.provider';
import { subscriptions, subscriptionPlans } from '../../database/schema';

/** Plan tiers, lowest first. Organizations without a subscription are on the first tier. */
export const PLAN_HIERARCHY = [
  'trial',
  'starter',
  'pro',
  'enterprise',
] as const;

/**
 * Enforces @RequiresPlan() and @RequiresFeature().
 *
 * Must run after SupabaseAuthGuard and OrganizationGuard:
 *
 * @example
 * @UseGuards(SupabaseAuthGuard, OrganizationGuard, PlanAccessGuard)
 * @RequiresPlan('pro')
 *
 * Fails closed: if the organization context is missing, access is denied.
 */
@Injectable()
export class PlanAccessGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly featureFlagsService: FeatureFlagsService,
    @Inject(DRIZZLE_TOKEN) private readonly db: DrizzleDB,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPlan = this.reflector.get<string | undefined>(
      REQUIRES_PLAN_KEY,
      context.getHandler(),
    );
    const requiredFeature = this.reflector.get<string | undefined>(
      REQUIRES_FEATURE_KEY,
      context.getHandler(),
    );

    if (!requiredPlan && !requiredFeature) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const organizationId: string | undefined =
      request.membership?.organizationId;

    if (!organizationId) {
      throw new ForbiddenException(
        'PlanAccessGuard requires OrganizationGuard to run first',
      );
    }

    const plan = await this.getOrganizationPlan(organizationId);

    if (requiredPlan) {
      const required = PLAN_HIERARCHY.indexOf(
        requiredPlan as (typeof PLAN_HIERARCHY)[number],
      );
      if (required === -1) {
        throw new Error(`Unknown plan in @RequiresPlan: ${requiredPlan}`);
      }
      const current = PLAN_HIERARCHY.indexOf(
        plan as (typeof PLAN_HIERARCHY)[number],
      );
      if (current < required) {
        throw new ForbiddenException(
          `This feature requires the ${requiredPlan} plan or higher (current plan: ${plan}).`,
        );
      }
    }

    if (requiredFeature) {
      const [planHasFeature, globallyEnabled] = await Promise.all([
        this.featureFlagsService.hasAccessToFeature(plan, requiredFeature),
        this.featureFlagsService.isFeatureEnabled(requiredFeature),
      ]);

      if (!planHasFeature) {
        throw new ForbiddenException(
          `This feature is not included in your current plan (${plan}).`,
        );
      }
      if (!globallyEnabled) {
        throw new ForbiddenException('This feature is currently unavailable.');
      }
    }

    return true;
  }

  /** Slug of the organization's active plan, or the lowest tier if it has none. */
  private async getOrganizationPlan(organizationId: string): Promise<string> {
    const [row] = await this.db
      .select({ slug: subscriptionPlans.slug })
      .from(subscriptions)
      .innerJoin(
        subscriptionPlans,
        eq(subscriptions.planId, subscriptionPlans.id),
      )
      .where(
        and(
          eq(subscriptions.organizationId, organizationId),
          inArray(subscriptions.status, ['active', 'trialing']),
        ),
      )
      .orderBy(desc(subscriptions.createdAt))
      .limit(1);

    return row?.slug ?? PLAN_HIERARCHY[0];
  }
}
