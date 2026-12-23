import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { MembershipsService } from './memberships.service';

type Role = 'owner' | 'admin' | 'member';

function setup(target: { role: Role } | undefined, ownerCount = 2) {
  const returning = jest
    .fn()
    .mockResolvedValue([{ id: 'm-target', role: 'updated' }]);
  const db = {
    query: {
      organizationMemberships: {
        findFirst: jest
          .fn()
          .mockResolvedValue(target && { id: 'm-target', ...target }),
        findMany: jest
          .fn()
          .mockResolvedValue(Array.from({ length: ownerCount }, () => ({}))),
      },
    },
    update: jest.fn(() => ({ set: () => ({ where: () => ({ returning }) }) })),
    delete: jest.fn(() => ({ where: jest.fn().mockResolvedValue(undefined) })),
  };
  return { service: new MembershipsService(db as never), db };
}

describe('MembershipsService owner protections', () => {
  describe('updateRole', () => {
    it('blocks admins from granting the owner role', async () => {
      const { service, db } = setup({ role: 'admin' });
      await expect(
        service.updateRole('org', 'u', 'owner', 'admin'),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(db.update).not.toHaveBeenCalled();
    });

    it('blocks admins from changing an owner', async () => {
      const { service } = setup({ role: 'owner' });
      await expect(
        service.updateRole('org', 'u', 'member', 'admin'),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('lets admins change regular members', async () => {
      const { service, db } = setup({ role: 'member' });
      await service.updateRole('org', 'u', 'admin', 'admin');
      expect(db.update).toHaveBeenCalled();
    });

    it('lets owners promote to owner', async () => {
      const { service, db } = setup({ role: 'admin' });
      await service.updateRole('org', 'u', 'owner', 'owner');
      expect(db.update).toHaveBeenCalled();
    });

    it('refuses to demote the last owner', async () => {
      const { service } = setup({ role: 'owner' }, 1);
      await expect(
        service.updateRole('org', 'u', 'member', 'owner'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('removeMember', () => {
    it('blocks admins from removing an owner', async () => {
      const { service, db } = setup({ role: 'owner' });
      await expect(
        service.removeMember('org', 'u', 'admin'),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(db.delete).not.toHaveBeenCalled();
    });

    it('refuses to remove the last owner', async () => {
      const { service } = setup({ role: 'owner' }, 1);
      await expect(
        service.removeMember('org', 'u', 'owner'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('lets admins remove members', async () => {
      const { service, db } = setup({ role: 'member' });
      await service.removeMember('org', 'u', 'admin');
      expect(db.delete).toHaveBeenCalled();
    });
  });
});
