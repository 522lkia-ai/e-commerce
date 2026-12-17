import type { ReactNode } from "react";
import { Dialog as PrimeDialog } from "primereact/dialog";

interface PanelProps {
  visible: boolean;
  onHide: () => void;
  /** `drawer` slides in from the right edge; `modal` is centred. */
  variant?: "modal" | "drawer";
  /** Extra class on the dialog shell, e.g. `dlg-lg` or `dlg-sm`. */
  size?: string;
  label?: string;
  children: ReactNode;
}

/**
 * PrimeReact dialog hosting the template's own `.dlg-panel` markup (head, body, foot), the same way the
 * catalog pages do (see views/catalog/panel/PanelDialog.tsx), plus the right-edge drawer variant.
 */
export default function Panel({ visible, onHide, variant = "modal", size = "", label, children }: PanelProps) {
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
      transitionOptions={{ timeout: 200 }}
      pt={{
        // primereact.css also styles `.dlg-drawer` (28rem root) for the shared Dialog wrapper, so the root is widened to the panel's 30rem here.
        root: { className: `dlg ${drawer ? "dlg-drawer" : ""} ${size}`.trim(), style: drawer ? { width: "min(30rem, 100vw)", borderRadius: 0 } : undefined, "aria-label": label } as never,
        mask: { className: "dlg-mask" },
        content: { className: "contents" },
      }}
    >
      {children}
    </PrimeDialog>
  );
}
