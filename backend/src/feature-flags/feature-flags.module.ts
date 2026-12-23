import { Module } from '@nestjs/common';
import { FeatureFlagsService } from './feature-flags.service';
import { FeatureFlagsController } from './feature-flags.controller';
import { PlanAccessGuard } from './guards/plan-access.guard';
import { DrizzleModule } from '../database/drizzle.module';

@Module({
  imports: [DrizzleModule],
  controllers: [FeatureFlagsController],
  providers: [FeatureFlagsService, PlanAccessGuard],
  exports: [FeatureFlagsService, PlanAccessGuard],
})
export class FeatureFlagsModule {}
