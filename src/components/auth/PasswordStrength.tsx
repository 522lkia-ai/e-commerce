import { passwordStrength } from "@/core/auth/validation";

const COLORS = ["", "#d0643f", "#e0a030", "#6fa84a", "#4f9a6a"];
const MESSAGES = [
  "Use 8+ characters with letters, numbers and a symbol.",
  "Weak. Add more characters.",
  "Fair. Mix upper and lower case.",
  "Good. Add a symbol to strengthen it.",
  "Strong password.",
];

export default function PasswordStrength({ value }: { value: string }) {
  const s = passwordStrength(value);
  return (
    <div className="mt-2">
      <div className="strength" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => <i key={i} style={{ background: i < s ? COLORS[s] : undefined }} />)}
      </div>
      <p className="mt-1 text-[11px] text-muted" aria-live="polite">{MESSAGES[s]}</p>
    </div>
  );
}
