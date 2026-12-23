import { subject as caslSubject } from '@casl/ability';

/**
 * Build CASL subject for authorization checks
 *
 * @param subjectType Subject type (e.g., 'Organization:Member')
 * @param subjectObject Object to check (with properties)
 * @returns CASL subject for ability.can() checks
 *
 * @example
 * const sub = buildSubject('Organization:Member', {
 *   assignedUserId: '123',
 *   role: 'admin'
 * });
 * ability.can('read', sub) // true/false
 */
export function buildSubject<T extends object>(
  subjectType: string,
  subjectObject: T,
) {
  return caslSubject(subjectType, subjectObject);
}
