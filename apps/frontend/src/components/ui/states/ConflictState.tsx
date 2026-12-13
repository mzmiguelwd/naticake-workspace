import { AlertTriangle } from 'lucide-react';

import { Button } from '../Button';
import { UI_MESSAGES } from '../ui.messages';

const M = UI_MESSAGES.conflict;

interface ConflictStateProps {
  onRefresh: () => void;
  onRetry: () => void;
}

/** Someone else changed the record: reload it or try again. */
export function ConflictState({ onRefresh, onRetry }: Readonly<ConflictStateProps>) {
  return (
    <section
      role="alert"
      className="flex flex-col gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-950"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
        <div>
          <h2 className="text-sm font-bold">{M.title}</h2>
          <p className="mt-1 text-xs leading-relaxed text-amber-900/80">{M.description}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2.5">
        <Button size="sm" onClick={onRefresh}>
          {M.refresh}
        </Button>
        <Button size="sm" variant="secondary" onClick={onRetry}>
          {M.retry}
        </Button>
      </div>
    </section>
  );
}
