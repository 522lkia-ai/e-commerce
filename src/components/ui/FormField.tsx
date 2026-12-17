import type { ReactNode } from "react";

interface FormFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  small?: string;
  hint?: string;
  error?: string;
  className?: string;
  children: ReactNode;
}

/** Label + control + hint/error (`data-field` is what the validation styles key on). */
export default function FormField({ label, htmlFor, required, small, hint, error, className = "", children }: FormFieldProps) {
  return (
    <div data-field className={className}>
      <label className="fld-label" htmlFor={htmlFor}>
        {label}{required && <> <span className="text-danger">*</span></>}{small && <> <small>{small}</small></>}
      </label>
      {children}
      {hint && !error && <p className="fld-hint">{hint}</p>}
      {error && <p className="fld-error" role="alert">{error}</p>}
    </div>
  );
}
