import { interpolateRules } from './interpolate-rules';
import type { CaslRule } from '../../database/schema/roles.schema';

const context = {
  user: { id: 'user-1', email: 'user@example.com' },
  membership: { organizationId: 'org-1' },
};

describe('interpolateRules', () => {
  it('substitutes placeholders in conditions', () => {
    const rules: CaslRule[] = [
      {
        action: 'read',
        subject: 'Project:Task',
        conditions: {
          assigneeId: '{{user.id}}',
          orgId: '{{ membership.organizationId }}',
        },
      },
    ];

    expect(interpolateRules(rules, context)[0].conditions).toEqual({
      assigneeId: 'user-1',
      orgId: 'org-1',
    });
  });

  it('handles nested objects and arrays', () => {
    const rules: CaslRule[] = [
      {
        action: 'read',
        subject: 'Project',
        conditions: {
          $or: [{ ownerId: '{{user.id}}' }, { tags: { $in: ['a'] } }],
        },
      },
    ];

    expect(interpolateRules(rules, context)[0].conditions).toEqual({
      $or: [{ ownerId: 'user-1' }, { tags: { $in: ['a'] } }],
    });
  });

  it('never evaluates template code', () => {
    const rules: CaslRule[] = [
      {
        action: 'read',
        subject: 'Project',
        conditions: { name: '<%= process.exit(1) %>', other: '${process.pid}' },
      },
    ];

    expect(interpolateRules(rules, context)[0].conditions).toEqual({
      name: '<%= process.exit(1) %>',
      other: '${process.pid}',
    });
  });

  it('rejects unknown placeholders instead of guessing', () => {
    const rules: CaslRule[] = [
      {
        action: 'read',
        subject: 'Project',
        conditions: { x: '{{user.password}}' },
      },
    ];
    expect(() => interpolateRules(rules, context)).toThrow(
      'Unknown placeholder',
    );
  });

  it('does not resolve prototype properties', () => {
    const rules: CaslRule[] = [
      {
        action: 'read',
        subject: 'Project',
        conditions: { x: '{{user.constructor}}' },
      },
    ];
    expect(() => interpolateRules(rules, context)).toThrow(
      'Unknown placeholder',
    );
  });

  it('does not mutate the input', () => {
    const rules: CaslRule[] = [
      {
        action: 'read',
        subject: 'Project',
        conditions: { ownerId: '{{user.id}}' },
      },
    ];
    interpolateRules(rules, context);
    expect(rules[0].conditions).toEqual({ ownerId: '{{user.id}}' });
  });
});
