import {
  Controller,
  Get,
  Inject,
  ServiceUnavailableException,
} from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { sql } from 'drizzle-orm';
import { DRIZZLE_TOKEN } from '../database/drizzle.provider';
import type { DrizzleDB } from '../database/drizzle.provider';

/**
 * Liveness / readiness probe for load balancers and uptime monitors.
 * GET /api/v1/health → 200 when the API and database are reachable, 503 otherwise.
 */
@Controller('health')
@SkipThrottle()
export class HealthController {
  constructor(@Inject(DRIZZLE_TOKEN) private readonly db: DrizzleDB) {}

  @Get()
  async check() {
    try {
      await this.db.execute(sql`select 1`);
    } catch {
      throw new ServiceUnavailableException({
        status: 'error',
        database: 'down',
      });
    }
    return { status: 'ok', database: 'up' };
  }
}
