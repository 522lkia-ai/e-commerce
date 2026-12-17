import type { ReactNode } from "react";
import { Dialog as PrimeDialog } from "primereact/dialog";

interface Props {
  visible: boolean;
  onHide: () => void;
  /** Slides in from the right edge instead of centering. */
  drawer?: boolean;
  label: string;
  children: ReactNode;
}

/** PrimeReact dialog that hosts the template's own `.dlg-panel` markup (head, body, foot), so it looks like the original `<dialog class="dlg">`. */
export default function PanelDialog({ visible, onHide, drawer, label, children }: Props) {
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
      aria-label={label}
      pt={{
        root: { className: drawer ? "dlg dlg-drawer" : "dlg" },
        mask: { className: drawer ? "dlg-mask !justify-end" : "dlg-mask" },
        content: { className: "contents" },
      }}
    >
      {children}
    </PrimeDialog>
  );
}
