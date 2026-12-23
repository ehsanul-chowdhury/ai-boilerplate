import { CaslRule } from '../../database/schema/roles.schema';

/**
 * Context for template interpolation
 */
export interface InterpolationContext {
  user: {
    id: string;
    email?: string;
  };
  membership?: {
    organizationId: string;
  };
}

const PLACEHOLDER = /^\{\{\s*([a-zA-Z]+(?:\.[a-zA-Z]+)*)\s*\}\}$/;

function resolvePath(context: InterpolationContext, path: string): unknown {
  return path.split('.').reduce<unknown>((value, key) => {
    if (
      value !== null &&
      typeof value === 'object' &&
      Object.hasOwn(value, key)
    ) {
      return (value as Record<string, unknown>)[key];
    }
    return undefined;
  }, context);
}

function interpolateValue(
  value: unknown,
  context: InterpolationContext,
): unknown {
  if (typeof value === 'string') {
    const match = PLACEHOLDER.exec(value);
    if (!match) return value;

    const resolved = resolvePath(context, match[1]);
    if (resolved === undefined) {
      // Unknown placeholder: refuse to build the ability rather than guess
      throw new Error(`Unknown placeholder in CASL rule: ${value}`);
    }
    return resolved;
  }

  if (Array.isArray(value)) {
    return value.map((item) => interpolateValue(item, context));
  }

  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        interpolateValue(item, context),
      ]),
    );
  }

  return value;
}

/**
 * Interpolate placeholders in CASL rules.
 *
 * A string value that is exactly `{{user.id}}`, `{{user.email}}` or
 * `{{membership.organizationId}}` is replaced by the value from the context.
 * No code is evaluated; values are substituted as data only.
 *
 * @example
 * { action: 'read', subject: 'Project:Task', conditions: { assigneeId: '{{user.id}}' } }
 * // → { action: 'read', subject: 'Project:Task', conditions: { assigneeId: '123' } }
 */
export function interpolateRules(
  rules: CaslRule[],
  context: InterpolationContext,
): CaslRule[] {
  return rules.map((rule) => interpolateValue(rule, context) as CaslRule);
}
