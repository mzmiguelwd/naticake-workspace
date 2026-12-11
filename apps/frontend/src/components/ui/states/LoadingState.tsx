import { UI_MESSAGES } from '../ui.messages';

interface LoadingStateProps {
  rows?: number;
}

export function LoadingState({ rows = 5 }: Readonly<LoadingStateProps>) {
  return (
    <output
      aria-label={UI_MESSAGES.loadingContent}
      className="block w-full space-y-3 animate-pulse"
    >
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className="h-14 w-full rounded-2xl border border-surface-variant/15 bg-surface-container-high/70"
        />
      ))}
      <span className="sr-only">{UI_MESSAGES.loading}</span>
    </output>
  );
}
