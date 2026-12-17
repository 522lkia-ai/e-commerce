import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Link } from "react-router-dom";

export const Hero = ({ icon, title, children }: { icon: string; title: string; children: ReactNode }) => (
  <>
    <span className="hero-ico mx-auto mb-5 !size-14"><i className={`ti ${icon}`} /></span>
    <h1 className="text-center text-2xl font-extrabold tracking-tight text-ink">{title}</h1>
    <p className="mx-auto mt-1.5 max-w-xs text-center text-sm text-muted">{children}</p>
  </>
);

export const BackLink = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link to={to} className="mt-6 flex items-center justify-center gap-1.5 text-xs font-semibold text-muted transition hover:text-ink">
    <i className="ti ti-arrow-left" />{children}
  </Link>
);

interface SubmitProps {
  label: string;
  busyLabel: string;
  icon?: string;
  busy: boolean;
  shine?: boolean;
}

export function SubmitButton({ label, busyLabel, icon = "ti-arrow-right", busy, shine }: SubmitProps) {
  return (
    <button
      type="submit"
      disabled={busy}
      className={`${shine ? "btn-shine " : ""}btn-primary btn-lg mt-1 w-full !rounded-xl font-bold shadow-lg shadow-primary/25`}
    >
      <span>{busy ? busyLabel : label}</span>
      <i className={`ti ${icon}`} />
    </button>
  );
}

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  icon?: string;
  error?: string;
  aside?: ReactNode;
  after?: ReactNode;
}

/** Labelled input with icon, inline error and (for passwords) a show/hide button. */
export function Field({ id, label, type = "text", value, onChange, icon = "ti-mail", error, aside, after, ...rest }: FieldProps) {
  const [shown, setShown] = useState(false);
  const password = type === "password";
  return (
    <div data-field>
      <div className="flex items-center justify-between">
        <label className="fld-label" htmlFor={id}>{label}</label>
        {aside}
      </div>
      <div className="fld-group">
        <i className={`ti ${icon} fld-ico`} />
        <input
          id={id}
          name={id}
          type={password && shown ? "text" : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`fld has-ico ${password ? "!pr-11" : ""} ${error ? "is-invalid" : ""}`}
          aria-invalid={error ? "true" : "false"}
          {...rest}
        />
        {password && (
          <button
            type="button"
            className="ibtn absolute right-1.5 top-1/2 -translate-y-1/2"
            aria-label={shown ? "Hide password" : "Show password"}
            aria-pressed={shown}
            onClick={() => setShown((s) => !s)}
          >
            <i className={`ti ${shown ? "ti-eye-off" : "ti-eye"}`} />
          </button>
        )}
      </div>
      {after}
      {error && <p className="fld-error" role="alert">{error}</p>}
    </div>
  );
}
