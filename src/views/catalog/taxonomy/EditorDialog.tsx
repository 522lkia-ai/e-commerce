import type { FormEvent, ReactNode } from "react";
import { Dialog } from "primereact/dialog";

interface Props {
  visible: boolean;
  onHide: () => void;
  onSubmit: () => void;
  /** Leading tile in the header (icon / logo preview). */
  preview: ReactNode;
  title: string;
  subtitle: string;
  titleId: string;
  saveLabel: string;
  onShow?: () => void;
  children: ReactNode;
}

/** Add / edit dialog with the template's header (preview tile, title, subtitle, close), scrolling body and footer. */
export default function EditorDialog({ visible, onHide, onSubmit, preview, title, subtitle, titleId, saveLabel, onShow, children }: Props) {
  const submit = (e: FormEvent) => { e.preventDefault(); onSubmit(); };
  return (
    <Dialog
      unstyled
      visible={visible}
      onHide={onHide}
      onShow={onShow}
      showHeader={false}
      modal
      dismissableMask
      draggable={false}
      resizable={false}
      aria-labelledby={titleId}
      pt={{ root: { className: "dlg-panel" }, mask: { className: "dlg-mask" }, content: { className: "contents" } }}
    >
      <form className="contents" onSubmit={submit} noValidate>
        <div className="dlg-head">
          {preview}
          <div className="min-w-0 flex-1"><p id={titleId} className="text-base font-extrabold text-ink">{title}</p><p className="text-xs text-muted">{subtitle}</p></div>
          <button type="button" className="ibtn" onClick={onHide} aria-label="Close"><i className="ti ti-x" /></button>
        </div>
        <div className="dlg-body space-y-4">{children}</div>
        <div className="dlg-foot">
          <button type="button" className="btn-soft" onClick={onHide}>Cancel</button>
          <button type="submit" className="btn-primary !rounded-xl !px-3.5 !py-2"><i className="ti ti-check" />{saveLabel}</button>
        </div>
      </form>
    </Dialog>
  );
}
