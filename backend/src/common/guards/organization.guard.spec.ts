import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { OrganizationGuard } from './organization.guard';

function contextFor(request: Record<string, unknown>): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('OrganizationGuard', () => {
  const findFirst = jest.fn();
  const db = { query: { organizationMemberships: { findFirst } } };
  const guard = new OrganizationGuard(db as never);

  beforeEach(() => findFirst.mockReset());

  it('allows members and attaches the membership', async () => {
    const membership = { id: 'm1', role: 'member', organizationId: 'org-1' };
    findFirst.mockResolvedValue(membership);
    const request: Record<string, unknown> = {
      user: { id: 'user-1' },
      params: { orgId: 'org-1' },
    };

    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true);
    expect(request.membership).toBe(membership);
  });

  it('rejects non-members', async () => {
    findFirst.mockResolvedValue(undefined);
    await expect(
      guard.canActivate(
        contextFor({ user: { id: 'user-1' }, params: { orgId: 'org-1' } }),
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects unauthenticated requests without querying', async () => {
    await expect(
      guard.canActivate(contextFor({ params: { orgId: 'org-1' } })),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(findFirst).not.toHaveBeenCalled();
  });

  it('ignores an organization id supplied in the request body', async () => {
    await expect(
      guard.canActivate(
        contextFor({
          user: { id: 'user-1' },
          params: {},
          body: { organizationId: 'org-1' },
        }),
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(findFirst).not.toHaveBeenCalled();
  });
});
