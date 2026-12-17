import type { FormEvent, ReactNode } from "react";
import { Dialog as PrimeDialog } from "primereact/dialog";

interface Props {
  title: string;
  subtitle: string;
  icon: string;
  tone: string;
  large?: boolean;
  onClose: () => void;
  onSubmit: () => void;
  submit: ReactNode;
  children: ReactNode;
}

/** The catalog dialog skin (.dlg-panel with icon header, body and footer) on a PrimeReact Dialog. */
export default function DlgShell({ title, subtitle, icon, tone, large, onClose, onSubmit, submit, children }: Props) {
  const send = (e: FormEvent) => { e.preventDefault(); onSubmit(); };
  return (
    <PrimeDialog
      unstyled
      visible
      onHide={onClose}
      showHeader={false}
      modal
      dismissableMask
      draggable={false}
      resizable={false}
      pt={{
        root: { className: "dlg-panel", style: large ? { width: "min(46rem, calc(100vw - 1.5rem))" } : undefined } as never,
        mask: { className: "dlg-mask" },
        content: { className: "contents" },
      }}
    >
      <form className="flex min-h-0 flex-1 flex-col" noValidate onSubmit={send} aria-label={title}>
        <div className="dlg-head">
          <span className={`oc-ico tone-${tone} !size-11 !text-xl`}><i className={`ti ${icon}`} /></span>
          <div className="min-w-0 flex-1"><p className="text-base font-extrabold text-ink">{title}</p><p className="text-xs text-muted">{subtitle}</p></div>
          <button type="button" className="ibtn" aria-label="Close" onClick={onClose}><i className="ti ti-x" /></button>
        </div>
        <div className="dlg-body space-y-4">{children}</div>
        <div className="dlg-foot">
          <button type="button" className="btn-soft" onClick={onClose}>Cancel</button>
          {submit}
        </div>
      </form>
    </PrimeDialog>
  );
}
