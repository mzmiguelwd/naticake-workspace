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
}: FilterButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`flex-shrink-0 flex items-center gap-1.5 h-11 px-4 rounded-full shadow-sm font-label-md text-label-md active:scale-95 transition-transform ${active ? "bg-primary text-on-primary" : "bg-surface-container-lowest text-on-surface"}`}
    >
      {indicatorColor && (
        <span className={`w-2 h-2 rounded-full ${indicatorColor}`}></span>
      )}
      <span>{label}</span>
      <span
        className={`px-1.5 py-0.5 rounded-full font-label-sm text-label-sm font-bold ${active ? "bg-surface-container-lowest/20 text-on-primary" : countColor || "bg-surface-container-lowest text-on-surface"}`}
      >
        {count}
      </span>
    </button>
  );
}
