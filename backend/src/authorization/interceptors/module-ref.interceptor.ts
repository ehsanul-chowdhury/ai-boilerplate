import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { Observable } from 'rxjs';

/**
 * Module Ref Interceptor
 *
 * Injects ModuleRef into request object so that
 * the @Authorize decorator can resolve policy handlers from DI container
 */
@Injectable()
export class ModuleRefInterceptor implements NestInterceptor {
  constructor(private moduleRef: ModuleRef) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    request['moduleRef'] = this.moduleRef;
    return next.handle();
  }
}
