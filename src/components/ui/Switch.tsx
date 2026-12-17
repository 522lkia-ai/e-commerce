interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  small?: boolean;
  disabled?: boolean;
}

/** Toggle switch (.sw). */
export default function Switch({ checked, onChange, label, small = true, disabled }: SwitchProps) {
  return (
    <label className={`sw ${small ? "sw-sm" : ""}`}>
      <input type="checkbox" checked={checked} disabled={disabled} aria-label={label} onChange={(e) => onChange(e.target.checked)} />
      <span />
    </label>
  );
}
