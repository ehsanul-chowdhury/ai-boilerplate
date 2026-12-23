/**
 * Policy Handler Interface
 *
 * Defines contract for authorization policies
 */
export interface PolicyHandler<TResource = any> {
  /**
   * Check if user is allowed to access resource
   *
   * @param user Authenticated user
   * @param resource Resource to check (contains action, subject, etc)
   * @returns true if allowed, false otherwise
   */
  isAllowed(user: any, resource: TResource): boolean | Promise<boolean>;
}
