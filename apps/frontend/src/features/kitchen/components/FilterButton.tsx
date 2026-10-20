interface FilterButtonProps {
  label: string;
  active: boolean;
  count: number;
  onClick: () => void;
  indicatorColor?: string;
  countColor?: string;
}

export function FilterButton({
  label,
  active,
  count,
  onClick,
  indicatorColor,
  countColor,
}: Readonly<FilterButtonProps>) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 flex items-center gap-1.5 h-9 px-3.5 rounded-full font-semibold text-xs active:scale-95 transition-all border ${
        active
          ? 'bg-on-surface text-surface border-on-surface'
          : 'bg-surface border-surface-variant/30 text-on-surface-variant hover:bg-surface-variant/20'
      }`}
    >
      {indicatorColor && !active && (
        <span className={`w-2 h-2 rounded-full ${indicatorColor}`}></span>
      )}
      <span>{label}</span>
      <span
        className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tracking-wide ${
          active
            ? 'bg-surface/20 text-surface'
            : countColor || 'bg-surface-variant/50 text-on-surface-variant'
        }`}
      >
        {count}
      </span>
    </button>
  );
}
