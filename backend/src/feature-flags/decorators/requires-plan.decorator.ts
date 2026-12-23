import { SetMetadata } from '@nestjs/common';

export const REQUIRES_PLAN_KEY = 'requires_plan';

/**
 * Decorator to require a minimum plan level for endpoint access
 *
 * @example
 * ```typescript
 * @Post('/events')
 * @RequiresPlan('pro')
 * async createEvent() {
 *   // Only users in organizations with 'pro' plan or higher can access
 * }
 * ```
 */
export const RequiresPlan = (plan: string) =>
  SetMetadata(REQUIRES_PLAN_KEY, plan);
