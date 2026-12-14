import { prisma } from '../../shared/db/prisma.js';
import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import type { PushSubscriptionInput, StoredPushSubscription } from './push.types.js';

const subscriptionSelect = { endpoint: true, p256dh: true, auth: true } as const;

export const pushRepository = {
  /** One row per device: a device signed in again by someone else moves to that user. */
  async upsert(
    userId: string,
    input: PushSubscriptionInput,
    userAgent: string | null,
  ): Promise<void> {
    const data = { userId, p256dh: input.keys.p256dh, auth: input.keys.auth, userAgent };
    await prisma.pushSubscription.upsert({
      where: { endpoint: input.endpoint },
      create: { endpoint: input.endpoint, ...data },
      update: data,
    });
  },

  /** Only the owner can turn a device off. */
  async remove(userId: string, endpoint: string): Promise<void> {
    await prisma.pushSubscription.deleteMany({ where: { endpoint, userId } });
  },

  /** The push service said the subscription is gone. */
  async removeGone(endpoint: string): Promise<void> {
    await prisma.pushSubscription.deleteMany({ where: { endpoint } });
  },

  /**
   * Devices of active users who verify transfers, in the right data scope: test proofs reach
   * only the Dev role, real proofs only the business roles (Admin bypasses permissions).
   */
  findTransferVerifiers(isTest: boolean): Promise<StoredPushSubscription[]> {
    return prisma.pushSubscription.findMany({
      where: {
        user: {
          isActive: true,
          role: isTest
            ? { systemRole: 'DEV' }
            : {
                OR: [
                  { systemRole: 'ADMIN' },
                  {
                    systemRole: null,
                    permissions: { some: { permissionKey: PERMISSIONS.transfersVerify } },
                  },
                ],
              },
        },
      },
      select: subscriptionSelect,
    });
  },
};

export type PushRepository = typeof pushRepository;
