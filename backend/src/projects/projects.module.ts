import { Module } from '@nestjs/common';
import { ProjectsController } from './projects.controller';
import { ProjectsService } from './projects.service';
import { DrizzleModule } from '../database/drizzle.module';
import { AuthorizationModule } from '../authorization/authorization.module';

@Module({
  imports: [DrizzleModule, AuthorizationModule],
  controllers: [ProjectsController],
  providers: [ProjectsService],
  exports: [ProjectsService],
})
export class ProjectsModule {}
