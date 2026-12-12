/** Public API of the transfer payments module: what server.ts and the bot may import. */
export {
  createTransferPayments,
  type TransferPaymentsRuntime,
} from './transfer-payments.module.js';
export type { TransferPaymentsService } from './transfer-payments.service.js';
export {
  createProofStorage,
  type ProofStorage,
  resolveProofStorageConfig,
} from './transfer-payments.storage.js';
export type {
  DownloadedFile,
  ReceiveProofResult,
  TransferCustomerNotifier,
  TransferStart,
} from './transfer-payments.types.js';
