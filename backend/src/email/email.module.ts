import { Module, DynamicModule, Provider } from '@nestjs/common';
import { EmailService, EMAIL_PROVIDER, EMAIL_CONFIG } from './email.service';
import { EmailProvider } from './interfaces';

export interface EmailModuleOptions {
  /**
   * Email provider implementation
   *
   * Projects must provide their own EmailProvider implementation
   * (e.g., SendgridEmailProvider, PostmarkEmailProvider, etc.)
   */
  provider?: EmailProvider;

  /**
   * Email configuration
   */
  config?: {
    defaultFrom: string;
    templatesPath?: string;
  };

  /**
   * Whether to make the module global
   * @default false
   */
  isGlobal?: boolean;
}

/**
 * Email Module
 *
 * Generic email module that works with any EmailProvider implementation.
 *
 * @example
 * ```typescript
 * // In app.module.ts
 * import { EmailModule } from './email/email.module';
 * import { SendgridEmailProvider } from './email/providers/sendgrid-email.provider';
 *
 * @Module({
 *   imports: [
 *     EmailModule.forRoot({
 *       provider: new SendgridEmailProvider(),
 *       config: {
 *         defaultFrom: 'noreply@example.com',
 *       },
 *       isGlobal: true,
 *     }),
 *   ],
 * })
 * export class AppModule {}
 * ```
 */
@Module({})
export class EmailModule {
  /**
   * Register EmailModule with options
   *
   * Use this method in AppModule to configure the email service.
   */
  static forRoot(options: EmailModuleOptions = {}): DynamicModule {
    const providers: Provider[] = [EmailService];

    if (options.provider) {
      providers.push({
        provide: EMAIL_PROVIDER,
        useValue: options.provider,
      });
    }

    if (options.config) {
      providers.push({
        provide: EMAIL_CONFIG,
        useValue: options.config,
      });
    }

    return {
      module: EmailModule,
      providers,
      exports: [EmailService],
      global: options.isGlobal ?? false,
    };
  }

  /**
   * Register EmailModule asynchronously
   *
   * Use this for async configuration (e.g., reading from ConfigService)
   *
   * @example
   * ```typescript
   * EmailModule.forRootAsync({
   *   imports: [ConfigModule],
   *   inject: [ConfigService],
   *   useFactory: async (configService: ConfigService) => ({
   *     provider: new SendgridEmailProvider(configService.get('SENDGRID_API_KEY')),
   *     config: {
   *       defaultFrom: configService.get('EMAIL_FROM'),
   *     },
   *   }),
   * })
   * ```
   */
  static forRootAsync(options: {
    imports?: any[];
    inject?: any[];
    useFactory: (
      ...args: any[]
    ) => Promise<EmailModuleOptions> | EmailModuleOptions;
    isGlobal?: boolean;
  }): DynamicModule {
    const providers: Provider[] = [
      EmailService,
      {
        provide: 'EMAIL_MODULE_OPTIONS',
        useFactory: options.useFactory,
        inject: options.inject || [],
      },
    ];

    // Provider for EMAIL_PROVIDER token
    providers.push({
      provide: EMAIL_PROVIDER,
      useFactory: (moduleOptions: EmailModuleOptions) => moduleOptions.provider,
      inject: ['EMAIL_MODULE_OPTIONS'],
    });

    // Provider for EMAIL_CONFIG token
    providers.push({
      provide: EMAIL_CONFIG,
      useFactory: (moduleOptions: EmailModuleOptions) => moduleOptions.config,
      inject: ['EMAIL_MODULE_OPTIONS'],
    });

    return {
      module: EmailModule,
      imports: options.imports || [],
      providers,
      exports: [EmailService],
      global: options.isGlobal ?? false,
    };
  }
}
