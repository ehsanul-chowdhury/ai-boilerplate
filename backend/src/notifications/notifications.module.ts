import { Module, DynamicModule, Provider } from '@nestjs/common';
import { DrizzleModule } from '../database/drizzle.module';
import {
  NotificationsService,
  NOTIFICATION_CHANNELS,
} from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { NotificationChannel } from './interfaces';
import { InAppChannel, EmailChannel } from './channels';
import { EmailService } from '../email/email.service';

export interface NotificationsModuleOptions {
  /**
   * Additional notification channels to register
   *
   * Built-in channels (InAppChannel, EmailChannel) are always included.
   * Projects can add custom channels (SmsChannel, PushChannel, etc).
   */
  additionalChannels?: NotificationChannel[];

  /**
   * Whether to make the module global
   * @default false
   */
  isGlobal?: boolean;
}

/**
 * Notifications Module
 *
 * Provides notification management with multi-channel support.
 * Built-in channels: in-app, email
 *
 * @example
 * ```typescript
 * // In app.module.ts
 * import { NotificationsModule } from './notifications/notifications.module';
 *
 * @Module({
 *   imports: [
 *     NotificationsModule.forRoot({
 *       isGlobal: true,
 *     }),
 *   ],
 * })
 * export class AppModule {}
 * ```
 *
 * @example With custom channels
 * ```typescript
 * NotificationsModule.forRoot({
 *   additionalChannels: [
 *     new SmsChannel(),
 *     new PushChannel(),
 *   ],
 *   isGlobal: true,
 * })
 * ```
 */
@Module({})
export class NotificationsModule {
  /**
   * Register NotificationsModule with options
   */
  static forRoot(options: NotificationsModuleOptions = {}): DynamicModule {
    const providers: Provider[] = [
      NotificationsService,
      {
        provide: NOTIFICATION_CHANNELS,
        // Built-in channels get the globally configured EmailService (if any)
        useFactory: (emailService?: EmailService) => [
          new InAppChannel(),
          new EmailChannel(emailService),
          ...(options.additionalChannels || []),
        ],
        inject: [{ token: EmailService, optional: true }],
      },
    ];

    return {
      module: NotificationsModule,
      imports: [DrizzleModule],
      providers,
      controllers: [NotificationsController],
      exports: [NotificationsService],
      global: options.isGlobal ?? false,
    };
  }

  /**
   * Register NotificationsModule asynchronously
   *
   * Use this for async configuration (e.g., reading from ConfigService)
   *
   * @example
   * ```typescript
   * NotificationsModule.forRootAsync({
   *   imports: [ConfigModule],
   *   inject: [ConfigService],
   *   useFactory: async (configService: ConfigService) => ({
   *     additionalChannels: [
   *       new SmsChannel(configService.get('TWILIO_ACCOUNT_SID')),
   *     ],
   *   }),
   * })
   * ```
   */
  static forRootAsync(options: {
    imports?: any[];
    inject?: any[];
    useFactory: (
      ...args: any[]
    ) => Promise<NotificationsModuleOptions> | NotificationsModuleOptions;
    isGlobal?: boolean;
  }): DynamicModule {
    const providers: Provider[] = [
      NotificationsService,
      {
        provide: 'NOTIFICATIONS_MODULE_OPTIONS',
        useFactory: options.useFactory,
        inject: options.inject || [],
      },
      {
        provide: NOTIFICATION_CHANNELS,
        useFactory: (
          moduleOptions: NotificationsModuleOptions,
          emailService?: EmailService,
        ) => [
          new InAppChannel(),
          new EmailChannel(emailService),
          ...(moduleOptions.additionalChannels || []),
        ],
        inject: [
          'NOTIFICATIONS_MODULE_OPTIONS',
          { token: EmailService, optional: true },
        ],
      },
    ];

    return {
      module: NotificationsModule,
      imports: [DrizzleModule, ...(options.imports || [])],
      providers,
      controllers: [NotificationsController],
      exports: [NotificationsService],
      global: options.isGlobal ?? false,
    };
  }
}
