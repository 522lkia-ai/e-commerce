import { useEffect, useRef } from "react";

interface ColorPickProps {
  value: string;
  onCommit?: (value: string) => void;
  onInput?: (value: string) => void;
  className?: string;
  label: string;
  id?: string;
}

/** Color input that commits on the native `change` event (when the picker closes), not on every drag step. */
export default function ColorPick({ value, onCommit, onInput, className = "cpick", label, id }: ColorPickProps) {
  const ref = useRef<HTMLInputElement>(null);
  const commitRef = useRef(onCommit);
  useEffect(() => { commitRef.current = onCommit; });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const h = () => commitRef.current?.(el.value);
    el.addEventListener("change", h);
    return () => el.removeEventListener("change", h);
  }, []);
  return <input ref={ref} id={id} type="color" className={className} defaultValue={value} key={value} onInput={(e) => onInput?.(e.currentTarget.value)} aria-label={label} />;
}
