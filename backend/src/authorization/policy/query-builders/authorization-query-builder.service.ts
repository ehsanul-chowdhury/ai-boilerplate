import { Injectable } from '@nestjs/common';
import {
  SQL,
  sql,
  and,
  or,
  eq,
  ne,
  inArray,
  notInArray,
  lt,
  lte,
  gt,
  gte,
  isNull,
  isNotNull,
} from 'drizzle-orm';
import { CaslRule } from '../../../database/schema/roles.schema';
import { PgColumn } from 'drizzle-orm/pg-core';

export type ColumnMap = Record<string, PgColumn>;

/**
 * Authorization Query Builder
 * Converts CASL rules into Drizzle SQL WHERE clauses
 *
 * @example
 * const queryBuilder = new AuthorizationQueryBuilder();
 * const whereClauses = queryBuilder.build(
 *   rules,
 *   'Organization:Member',
 *   'read',
 *   { userId: memberships.userId, role: memberships.role }
 * );
 *
 * const members = await db.select()
 *   .from(memberships)
 *   .where(whereClauses);
 */
@Injectable()
export class AuthorizationQueryBuilder {
  /**
   * Build SQL WHERE clause from CASL rules
   *
   * @param rules CASL rules for subject/action
   * @param subject Subject type (e.g., 'Organization:Member')
   * @param action Action to check (e.g., 'read', 'list')
   * @param columns Column map for the table (e.g., { userId: memberships.userId })
   * @returns Drizzle SQL WHERE clause or undefined (no restrictions)
   */
  build(
    rules: CaslRule[],
    subject: string,
    action: string,
    columns: ColumnMap,
  ): SQL | undefined {
    // Filter relevant rules
    const relevantRules = rules.filter((r) =>
      this.isRelevantRule(r, subject, action),
    );

    if (relevantRules.length === 0) {
      // No matching rules → deny all
      return sql`FALSE`;
    }

    // Check for wildcard (manage all)
    const hasWildcard = relevantRules.some(
      (r) => r.subject === 'all' && r.action === 'manage',
    );

    if (hasWildcard) {
      // Full access → no WHERE clause needed
      return undefined;
    }

    // Build positive conditions (non-inverted rules)
    const positiveConditions = relevantRules
      .filter((r) => !r.inverted)
      .map((rule) => this.buildCondition(rule.conditions, columns))
      .filter((cond): cond is SQL => cond !== undefined);

    if (positiveConditions.length === 0) {
      // No conditions → full access for this subject
      return undefined;
    }

    // Apply OR logic between positive conditions
    let whereClauses = or(...positiveConditions);

    // Apply prohibition rules (inverted)
    const prohibitions = relevantRules
      .filter((r) => r.inverted)
      .map((rule) => this.buildCondition(rule.conditions, columns))
      .filter((cond): cond is SQL => cond !== undefined);

    if (prohibitions.length > 0) {
      // NOT (prohibition1 OR prohibition2 OR ...)
      const prohibitionClause = sql`NOT (${or(...prohibitions)})`;
      whereClauses = whereClauses
        ? and(whereClauses, prohibitionClause)
        : prohibitionClause;
    }

    return whereClauses;
  }

  /**
   * Check if rule is relevant for subject/action
   */
  private isRelevantRule(
    rule: CaslRule,
    subject: string,
    action: string,
  ): boolean {
    const subjectMatches = rule.subject === subject || rule.subject === 'all';

    const actionMatches =
      rule.action === action ||
      rule.action === 'manage' ||
      (Array.isArray(rule.action) && rule.action.includes(action));

    return subjectMatches && actionMatches;
  }

  /**
   * Convert MongoDB-style conditions to Drizzle SQL
   */
  private buildCondition(
    conditions: Record<string, any> | undefined,
    columns: ColumnMap,
  ): SQL | undefined {
    if (!conditions || Object.keys(conditions).length === 0) {
      return undefined;
    }

    const clauses: SQL[] = [];

    for (const [field, value] of Object.entries(conditions)) {
      const column = columns[field];

      if (!column) {
        console.warn(`Column not found in column map: ${field}`);
        continue;
      }

      const clause = this.buildFieldCondition(column, value);
      if (clause) {
        clauses.push(clause);
      }
    }

    return clauses.length > 0 ? and(...clauses) : undefined;
  }

  /**
   * Build condition for a single field
   */
  private buildFieldCondition(column: PgColumn, value: any): SQL | undefined {
    // MongoDB operators
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      const clauses: SQL[] = [];

      for (const [operator, operand] of Object.entries(value)) {
        let clause: SQL | undefined;

        switch (operator) {
          case '$eq':
            clause = eq(column, operand);
            break;

          case '$ne':
            clause = ne(column, operand);
            break;

          case '$in':
            if (Array.isArray(operand)) {
              clause = inArray(column, operand);
            }
            break;

          case '$nin':
            if (Array.isArray(operand)) {
              clause = notInArray(column, operand);
            }
            break;

          case '$lt':
            clause = lt(column, operand);
            break;

          case '$lte':
            clause = lte(column, operand);
            break;

          case '$gt':
            clause = gt(column, operand);
            break;

          case '$gte':
            clause = gte(column, operand);
            break;

          case '$exists':
            clause = operand ? isNotNull(column) : isNull(column);
            break;

          default:
            console.warn(`Unsupported operator: ${operator}`);
        }

        if (clause) {
          clauses.push(clause);
        }
      }

      return clauses.length > 0 ? and(...clauses) : undefined;
    }

    // Simple equality
    return eq(column, value);
  }

  /**
   * Build query filter function (for use in services)
   *
   * @example
   * const filterFn = queryBuilder.buildFilter(rules, 'Organization:Member', 'list', {
   *   userId: memberships.userId,
   *   role: memberships.role
   * });
   *
   * const query = db.select().from(memberships);
   * const filteredQuery = filterFn(query);
   */
  buildFilter(
    rules: CaslRule[],
    subject: string,
    action: string,
    columns: ColumnMap,
  ): (query: any) => any {
    return (query: any) => {
      const whereClauses = this.build(rules, subject, action, columns);

      if (whereClauses) {
        return query.where(whereClauses);
      }

      return query;
    };
  }
}
