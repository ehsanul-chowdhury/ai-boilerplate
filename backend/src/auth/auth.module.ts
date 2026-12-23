import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { SupabaseJwtStrategy } from './strategies/supabase-jwt.strategy';
import { SupabaseModule } from '../supabase/supabase.module';
import { DrizzleModule } from '../database/drizzle.module';

/**
 * Auth Module
 * Handles authentication with Supabase JWT
 */
@Module({
  imports: [
    ConfigModule,
    PassportModule.register({ defaultStrategy: 'supabase-jwt' }),
    SupabaseModule,
    DrizzleModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, SupabaseJwtStrategy],
  exports: [AuthService, SupabaseJwtStrategy],
})
export class AuthModule {}
