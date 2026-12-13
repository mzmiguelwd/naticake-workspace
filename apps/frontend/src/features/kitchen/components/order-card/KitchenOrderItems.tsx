import { useState } from 'react';

import type { KdsQueueItem } from '../../kitchen.types';

/**
 * The products of an order. While it is being prepared each one can be ticked off; the ticks
 * stay on this screen only (they are a cook's checklist, not order data).
 */
export function KitchenOrderItems({
  items,
  isChecklist,
}: Readonly<{ items: KdsQueueItem['items']; isChecklist: boolean }>) {
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  return (
    <ul className="flex flex-col gap-2">
      {items.map((item) => {
        if (!isChecklist) {
          return (
            <li key={item.id} className="flex items-start gap-2.5">
              <span className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md bg-surface-variant/30 px-1.5 text-xs font-bold tabular-nums text-on-surface">
                {item.quantity}x
              </span>
              <span className="text-sm font-bold text-on-surface">{item.name}</span>
            </li>
          );
        }

        const isChecked = Boolean(checked[item.id]);
        return (
          <li key={item.id}>
            <label className="-mx-2 flex cursor-pointer select-none items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-surface-variant/15">
              <input
                type="checkbox"
                checked={isChecked}
                onChange={() => setChecked((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                className="h-5 w-5 cursor-pointer rounded border-surface-variant/50 text-primary focus:ring-primary"
              />
              <span
                className={`text-sm font-bold tabular-nums transition-colors ${
                  isChecked ? 'text-on-surface-variant/50 line-through' : 'text-on-surface'
                }`}
              >
                {item.quantity}x {item.name}
              </span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}
