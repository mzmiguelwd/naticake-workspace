import { CheckCircle2 } from 'lucide-react';

interface SuccessStateProps {
  message: string;
}

export function SuccessState({ message }: Readonly<SuccessStateProps>) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
    >
      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
      <p>{message}</p>
    </div>
  );
}
