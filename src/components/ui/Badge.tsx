import type { ReactNode } from "react";

export type BadgeTone = "success" | "warning" | "danger" | "info" | "muted";

export default function Badge({ tone = "muted", children }: { tone?: BadgeTone; children: ReactNode }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}
