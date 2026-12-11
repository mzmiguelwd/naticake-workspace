import { z } from 'zod';

import { DAY_MS } from '../../shared/time/time.constants.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_RANGE_DAYS = 366;

export const dateRangeQuerySchema = z
  .object({
    from: z.string().regex(DATE_RE, 'from debe tener formato YYYY-MM-DD'),
    to: z.string().regex(DATE_RE, 'to debe tener formato YYYY-MM-DD'),
  })
  .superRefine((data, ctx) => {
    const start = Date.parse(`${data.from}T00:00:00-05:00`);
    const end = Date.parse(`${data.to}T23:59:59.999-05:00`);

    if (Number.isNaN(start) || Number.isNaN(end)) {
      ctx.addIssue({ code: 'custom', message: 'Rango de fechas inválido' });
      return;
    }

    if (end < start) {
      ctx.addIssue({
        code: 'custom',
        path: ['to'],
        message: 'to debe ser mayor o igual a from',
      });
      return;
    }

    const diffDays = Math.ceil((end - start) / DAY_MS);
    if (diffDays > MAX_RANGE_DAYS) {
      ctx.addIssue({
        code: 'custom',
        path: ['to'],
        message: `El rango máximo permitido es de ${MAX_RANGE_DAYS} días`,
      });
    }
  });

export const salesReportQuerySchema = dateRangeQuerySchema.and(
  z.object({
    groupBy: z.enum(['day', 'week', 'month']).default('day'),
  }),
);

export type DateRangeQuery = z.infer<typeof dateRangeQuerySchema>;
export type SalesReportQuery = z.infer<typeof salesReportQuerySchema>;
