import type { ReactNode } from "react";
import { Dialog as PrimeDialog } from "primereact/dialog";

interface PanelDialogProps {
  visible: boolean;
  onHide: () => void;
  /** Extra class on the dialog shell, e.g. `dlg-lg`. */
  size?: string;
  children: ReactNode;
}

/**
 * PrimeReact dialog that hosts the template's own `.dlg-panel` markup (head, body, foot),
 * so the look matches the original `<dialog class="dlg">` exactly.
 */
export default function PanelDialog({ visible, onHide, size = "", children }: PanelDialogProps) {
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
      transitionOptions={{ timeout: 200 }}
      pt={{ root: { className: `dlg ${size}`.trim() }, mask: { className: "dlg-mask" }, content: { className: "contents" } }}
    >
      {children}
    </PrimeDialog>
  );
}
