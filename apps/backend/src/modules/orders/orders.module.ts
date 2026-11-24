import { authenticate, requirePermission } from '../auth/index.js';
import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { orderCreationRepository } from './creation/order-creation.repository.js';
import { createOrderCreationService } from './creation/order-creation.service.js';
import { createOrdersController } from './orders.controller.js';
import { createOrdersRouter } from './orders.routes.js';

export function createOrdersModule() {
  const orderCreationService = createOrderCreationService(orderCreationRepository);

  return createOrdersRouter(createOrdersController(orderCreationService), {
    authenticate,
    requireView: requirePermission(PERMISSIONS.ordersView),
    requireCancel: requirePermission(PERMISSIONS.ordersCancel),
    requireCreate: requirePermission(PERMISSIONS.ordersCreate),
    requireEdit: requirePermission(PERMISSIONS.ordersEdit),
    requireConfirmPayment: requirePermission(PERMISSIONS.paymentsConfirm),
  });
}
