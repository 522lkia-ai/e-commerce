import type { ElementType, HTMLAttributes } from "react";

interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: ElementType;
}

/** The `.card` surface used across the template. */
export default function Card({ as: Tag = "section", className = "", ...rest }: CardProps) {
  return <Tag className={`card ${className}`.trim()} {...rest} />;
}
