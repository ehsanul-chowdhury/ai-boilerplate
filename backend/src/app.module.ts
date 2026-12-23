import { Logger, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { DrizzleModule } from './database/drizzle.module';
import { SupabaseModule } from './supabase/supabase.module';
import { AuthModule } from './auth/auth.module';
import { OrganizationsModule } from './organizations/organizations.module';
import { FeatureFlagsModule } from './feature-flags/feature-flags.module';
import { EmailModule } from './email/email.module';
import {
  ConsoleEmailProvider,
  ResendEmailProvider,
  SmtpEmailProvider,
} from './email/providers';
import { NotificationsModule } from './notifications/notifications.module';
import { AuthorizationModule } from './authorization/authorization.module';
import { ProjectsModule } from './projects/projects.module';
import { TasksModule } from './tasks/tasks.module';
import { HealthModule } from './health/health.module';
import databaseConfig from './config/database.config';
import supabaseConfig from './config/supabase.config';
import { validateEnv } from './config/env.validation';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [databaseConfig, supabaseConfig],
      envFilePath: '.env',
      validate: validateEnv,
    }),

    // Global rate limit (per client IP). Tune with RATE_LIMIT_PER_MINUTE.
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        {
          ttl: 60_000,
          limit: config.get<number>('RATE_LIMIT_PER_MINUTE', 120),
        },
      ],
    }),

    DrizzleModule,
    SupabaseModule,
    AuthModule,
    AuthorizationModule,
    OrganizationsModule,
    FeatureFlagsModule,

    // Email: Resend when RESEND_API_KEY is set, local Supabase mail catcher in
    // development, otherwise log emails to the console.
    EmailModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const apiKey = config.get<string>('RESEND_API_KEY');
        const nodeEnv = config.get<string>('NODE_ENV');

        let provider;
        if (apiKey) {
          provider = new ResendEmailProvider(apiKey);
        } else if (nodeEnv === 'development') {
          provider = new SmtpEmailProvider({
            host: 'localhost',
            port: 54325, // Supabase local mail catcher (Mailpit) SMTP port
            secure: false,
          });
        } else {
          if (nodeEnv === 'production') {
            new Logger('EmailModule').warn(
              'RESEND_API_KEY is not set: emails will only be logged, not delivered',
            );
          }
          provider = new ConsoleEmailProvider();
        }

        return {
          provider,
          config: {
            defaultFrom:
              config.get<string>('EMAIL_FROM') || 'noreply@example.com',
          },
        };
      },
      isGlobal: true,
    }),

    NotificationsModule.forRoot(),
    ProjectsModule,
    TasksModule,
    HealthModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
