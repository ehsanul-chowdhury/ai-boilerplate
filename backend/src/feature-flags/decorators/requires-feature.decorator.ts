import { SetMetadata } from '@nestjs/common';

export const REQUIRES_FEATURE_KEY = 'requires_feature';

/**
 * Decorator to require a specific feature to be available in the organization's plan
 *
 * @example
 * ```typescript
 * @Post('/auto-registration')
 * @RequiresFeature('auto-registration')
 * async generateLink() {
 *   // Only organizations with 'auto-registration' feature can access
 * }
 * ```
 */
export const RequiresFeature = (feature: string) =>
  SetMetadata(REQUIRES_FEATURE_KEY, feature);
