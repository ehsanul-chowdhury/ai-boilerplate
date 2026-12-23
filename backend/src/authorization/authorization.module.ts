import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { DrizzleModule } from '../database/drizzle.module';
import { PolicyAuthorizationService } from './policy/policy-authorization.service';
import { AuthorizationQueryBuilder } from './policy/query-builders/authorization-query-builder.service';
import { OrganizationRolePolicy } from './policies/organization-role.policy';
import { ModuleRefInterceptor } from './interceptors/module-ref.interceptor';
import { AuthorizationController } from './authorization.controller';

/**
 * Authorization Module
 * Provides CASL-based authorization services
 */
@Module({
  imports: [DrizzleModule],
  controllers: [AuthorizationController],
  providers: [
    PolicyAuthorizationService,
    AuthorizationQueryBuilder,
    OrganizationRolePolicy,
    {
      provide: APP_INTERCEPTOR,
      useClass: ModuleRefInterceptor,
    },
  ],
  exports: [
    PolicyAuthorizationService,
    AuthorizationQueryBuilder,
    OrganizationRolePolicy,
  ],
})
export class AuthorizationModule {}
