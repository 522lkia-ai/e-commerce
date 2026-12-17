import type { ReactNode } from "react";
import { Dialog as PrimeDialog } from "primereact/dialog";

interface DialogProps {
  visible: boolean;
  onHide: () => void;
  title: ReactNode;
  /** Small line under the title. */
  subtitle?: ReactNode;
  /** Leading tile in the header (e.g. an `IconTile`). */
  icon?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** `drawer` slides in from the right edge. */
  variant?: "modal" | "drawer";
  /** `dlg-sm` / `dlg-lg` to change the panel width. */
  size?: "" | "dlg-sm" | "dlg-lg";
  className?: string;
}

/**
 * Modal / drawer on PrimeReact Dialog, rendering the template's own `<dialog class="dlg">` markup
 * (`.dlg-panel` with `.dlg-head` / `.dlg-body` / `.dlg-foot`) so it looks exactly like the original.
 * Closes on Esc, the close button and a backdrop click.
 */
export function Dialog({ visible, onHide, title, subtitle, icon, children, footer, variant = "modal", size = "", className = "" }: DialogProps) {
  const drawer = variant === "drawer";
  return (
    <PrimeDialog
      unstyled
      visible={visible}
      onHide={onHide}
      showHeader={false}
      modal
      dismissableMask
      draggable={false}
      resizable={false}
      position={drawer ? "right" : "center"}
      transitionOptions={{ timeout: 250 }}
      pt={{
        root: { className: `dlg ${drawer ? "dlg-drawer" : ""} ${size} ${className}`.replace(/\s+/g, " ").trim() },
        mask: { className: "dlg-mask" },
        content: { className: "contents" },
      }}
    >
      <div className="dlg-panel">
        <div className="dlg-head">
          {icon}
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-extrabold text-ink">{title}</p>
            {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
          </div>
          <button type="button" className="ibtn" aria-label="Close" onClick={onHide}><i className="ti ti-x" /></button>
        </div>
        <div className={`dlg-body ${drawer ? "space-y-4" : ""}`.trim()}>{children}</div>
        {footer && <div className="dlg-foot">{footer}</div>}
      </div>
    </PrimeDialog>
  );
}
