import { Switch } from '../../../components/ui/Switch';

interface ProductToggleRowProps {
  label: string;
  hint: string;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}

/** One on/off setting of the product form, with a short explanation under its label. */
export function ProductToggleRow({
  label,
  hint,
  checked,
  disabled,
  onChange,
}: Readonly<ProductToggleRowProps>) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-surface-variant/30 bg-surface-container-lowest px-3.5 py-2.5">
      <div>
        <p className="text-sm font-medium text-on-surface">{label}</p>
        <p className="text-xs text-on-surface-variant">{hint}</p>
      </div>
      <Switch checked={checked} label={label} disabled={disabled} onChange={onChange} />
    </div>
  );
}
