import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "soft" | "ghost";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  icon?: string;
}

const variantClass: Record<Variant, string> = { primary: "btn-primary", soft: "btn-soft", ghost: "btn-ghost" };

export default function Button({ variant = "soft", icon, className = "", children, type = "button", ...rest }: ButtonProps) {
  return (
    <button type={type} className={`${variantClass[variant]} ${className}`.trim()} {...rest}>
      {icon && <i className={`ti ${icon}`} />}
      {children}
    </button>
  );
}
