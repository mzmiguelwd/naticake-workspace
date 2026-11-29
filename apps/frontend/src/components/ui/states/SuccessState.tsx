import { CheckCircle2 } from 'lucide-react';

interface SuccessStateProps {
  message: string;
}

export function SuccessState({ message }: Readonly<SuccessStateProps>) {
  return (
    <output
      aria-live="polite"
      className="flex items-center gap-2.5 rounded-2xl border border-tertiary/25 bg-tertiary/10 px-4 py-3 text-sm font-medium text-tertiary"
    >
      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
      <p>{message}</p>
    </output>
  );
}
