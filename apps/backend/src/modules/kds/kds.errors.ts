import { AppError, httpErrors } from '../../shared/errors/app-error.js';

export const kdsErrors = {
  invalidStreamTicket: () =>
    httpErrors.unauthorized('KDS_INVALID_TICKET', 'El ticket de conexión es inválido o expiró.'),
  maxConnectionsReached: () =>
    new AppError(
      'KDS_MAX_CONNECTIONS',
      503,
      'Se alcanzó el límite máximo de pantallas de cocina conectadas.',
    ),
};
