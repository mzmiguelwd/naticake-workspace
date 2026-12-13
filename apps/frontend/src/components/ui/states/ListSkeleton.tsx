/**
 * First-load placeholders shaped like the content (docs/architecture/ui-patterns.md, section 2),
 * so nothing jumps when it arrives. Refreshes keep the current data instead.
 *
 * - `card`: title with a badge, two lines and a footer (orders, combos, events).
 * - `row`: round avatar, two lines and a badge (users, chats).
 * - `media`: square image, two lines and an action (catalog products).
 * - `section`: a titled block with fields (settings, profile, details).
 * - `chat`: message bubbles on both sides (a conversation).
 */
export type SkeletonVariant = 'card' | 'row' | 'media' | 'section' | 'chat';

interface ListSkeletonProps {
  variant: SkeletonVariant;
  rows?: number;
  /** Read by screen readers, e.g. "Cargando pedidos". */
  label: string;
}

const BLOCK = 'rounded-md bg-surface-variant/30';
const SURFACE =
  'rounded-2xl border border-surface-variant/20 bg-surface-container-lowest shadow-sm';

function CardRow() {
  return (
    <div className={`space-y-3 p-4 ${SURFACE}`}>
      <div className="flex items-center justify-between gap-3">
        <div className={`h-4 w-1/3 ${BLOCK} bg-surface-variant/40`} />
        <div className="h-6 w-20 rounded-full bg-surface-variant/25" />
      </div>
      <div className={`h-3 w-3/4 ${BLOCK}`} />
      <div className={`h-3 w-1/2 ${BLOCK}`} />
      <div className="flex justify-between border-t border-surface-variant/15 pt-3">
        <div className={`h-3 w-1/4 ${BLOCK}`} />
        <div className={`h-4 w-16 ${BLOCK} bg-surface-variant/40`} />
      </div>
    </div>
  );
}

function AvatarRow({ square }: Readonly<{ square: boolean }>) {
  return (
    <div className={`flex items-center gap-3 p-3.5 ${SURFACE}`}>
      <div
        className={`h-12 w-12 shrink-0 bg-surface-variant/30 ${square ? 'rounded-xl' : 'rounded-full'}`}
      />
      <div className="min-w-0 flex-1 space-y-2">
        <div className={`h-4 w-3/5 ${BLOCK} bg-surface-variant/40`} />
        <div className={`h-3 w-2/5 ${BLOCK}`} />
      </div>
      <div className="h-6 w-14 shrink-0 rounded-lg bg-surface-variant/20" />
    </div>
  );
}

function SectionBlock() {
  return (
    <div className={`space-y-4 p-5 ${SURFACE}`}>
      <div className={`h-5 w-1/3 ${BLOCK} bg-surface-variant/40`} />
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="space-y-2">
          <div className={`h-3 w-1/4 ${BLOCK}`} />
          <div className="h-11 w-full rounded-xl bg-surface-variant/20" />
        </div>
      ))}
    </div>
  );
}

function ChatBubbles() {
  const sides = ['start', 'start', 'end', 'start', 'end', 'end'] as const;
  return (
    <div className="space-y-3 p-4">
      {sides.map((side, index) => (
        <div key={index} className={`flex ${side === 'end' ? 'justify-end' : 'justify-start'}`}>
          <div
            className={`h-10 rounded-2xl bg-surface-variant/25 ${index % 2 === 0 ? 'w-3/5' : 'w-2/5'}`}
          />
        </div>
      ))}
    </div>
  );
}

function SkeletonItem({ variant }: Readonly<{ variant: SkeletonVariant }>) {
  switch (variant) {
    case 'card':
      return <CardRow />;
    case 'row':
      return <AvatarRow square={false} />;
    case 'media':
      return <AvatarRow square />;
    case 'section':
      return <SectionBlock />;
    case 'chat':
      return <ChatBubbles />;
  }
}

export function ListSkeleton({ variant, rows = 4, label }: Readonly<ListSkeletonProps>) {
  const count = variant === 'chat' ? 1 : rows;
  return (
    <output aria-label={label} className="flex w-full flex-col gap-3 animate-pulse">
      {Array.from({ length: count }, (_, index) => (
        <SkeletonItem key={index} variant={variant} />
      ))}
      <span className="sr-only">{label}…</span>
    </output>
  );
}
