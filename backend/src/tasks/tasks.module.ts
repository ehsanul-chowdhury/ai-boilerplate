import { Module } from '@nestjs/common';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';
import { DrizzleModule } from '../database/drizzle.module';
import { AuthorizationModule } from '../authorization/authorization.module';

@Module({
  imports: [DrizzleModule, AuthorizationModule],
  controllers: [TasksController],
  providers: [TasksService],
  exports: [TasksService],
})
export class TasksModule {}
