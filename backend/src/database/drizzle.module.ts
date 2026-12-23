import { Inject, Module, OnApplicationShutdown } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DRIZZLE_TOKEN, drizzleProvider } from './drizzle.provider';
import type { DrizzleDB } from './drizzle.provider';

/**
 * Drizzle Module
 * Provides the shared database connection and closes it on shutdown.
 */
@Module({
  imports: [ConfigModule],
  providers: [drizzleProvider],
  exports: [drizzleProvider],
})
export class DrizzleModule implements OnApplicationShutdown {
  constructor(@Inject(DRIZZLE_TOKEN) private readonly db: DrizzleDB) {}

  async onApplicationShutdown() {
    await this.db.$client.end({ timeout: 5 });
  }
}
