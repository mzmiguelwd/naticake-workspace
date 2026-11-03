interface SuccessStateProps {
  message: string;
}

export function SuccessState({ message }: SuccessStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-3 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-green-900"
    >
      <span
        aria-hidden="true"
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-green-200 font-bold"
      >
        ✓
      </span>

      <p className="text-sm font-medium">{message}</p>
    </div>
  );
}
