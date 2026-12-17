import type { ReactNode } from "react";

interface EmptyProps {
  icon?: string;
  title: string;
  text?: string;
  action?: ReactNode;
}

export default function Empty({ icon = "ti-search", title, text = "", action }: EmptyProps) {
  return (
    <div className="empty">
      <span className="empty-ico"><i className={`ti ${icon}`} /></span>
      <p className="text-base font-bold text-ink">{title}</p>
      <p className="max-w-sm text-xs text-muted">{text}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
