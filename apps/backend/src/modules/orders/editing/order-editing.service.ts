import * as ordersRepository from '../orders.repository.js';
import type { UpdateOrderCommand } from '../orders.repository.js';

export async function updateOrder(command: UpdateOrderCommand) {
  return ordersRepository.updateOrder(command);
}
