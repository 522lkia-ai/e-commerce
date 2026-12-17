import { useEffect, useRef, type ClipboardEvent, type KeyboardEvent } from "react";

interface OtpInputProps {
  value: string;
  length?: number;
  invalid?: boolean;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
}

/** Six single-digit boxes: auto-advance, Backspace/arrow keys and paste. */
export default function OtpInput({ value, length = 6, invalid, onChange, onComplete }: OtpInputProps) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  // Keystrokes can arrive faster than React re-renders, so edits build on the latest value held here.
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);
  // a wrong code clears the boxes and focus goes back to the first one (template wireOtp().fail)
  useEffect(() => {
    if (invalid) refs.current[0]?.focus();
  }, [invalid]);
  const read = () => Array.from({ length }, (_, i) => latest.current[i] ?? "");
  const digits = Array.from({ length }, (_, i) => value[i] ?? "");

  const commit = (next: string[]) => {
    const code = next.join("");
    latest.current = code;
    onChange(code);
    if (code.length === length) onComplete?.(code);
  };

  const onInput = (i: number, raw: string) => {
    const d = raw.replace(/\D/g, "").slice(-1);
    const next = read();
    next[i] = d;
    commit(next);
    if (d && i < length - 1) refs.current[i + 1]?.focus();
  };

  const onKey = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !read()[i] && i > 0) {
      const next = read();
      next[i - 1] = "";
      commit(next);
      refs.current[i - 1]?.focus();
    } else if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
    else if (e.key === "ArrowRight" && i < length - 1) refs.current[i + 1]?.focus();
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    commit(Array.from({ length }, (_, k) => pasted[k] ?? ""));
    refs.current[Math.min(pasted.length, length - 1)]?.focus();
  };

  return (
    <div className={`otp ${invalid ? "is-invalid" : ""}`} role="group" aria-label="Verification code">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          value={d}
          inputMode="numeric"
          maxLength={1}
          autoComplete={i ? "off" : "one-time-code"}
          aria-label={`Digit ${i + 1}`}
          autoFocus={i === 0}
          onChange={(e) => onInput(i, e.target.value)}
          onKeyDown={(e) => onKey(i, e)}
          onPaste={onPaste}
        />
      ))}
    </div>
  );
}
