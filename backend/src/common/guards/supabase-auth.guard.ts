import { Injectable, ExecutionContext } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Observable } from 'rxjs';

/**
 * Supabase Auth Guard
 * Protects routes requiring authentication
 * Uses 'supabase-jwt' strategy
 */
@Injectable()
export class SupabaseAuthGuard extends AuthGuard('supabase-jwt') {
  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    return super.canActivate(context);
  }
}
