import { useEffect, useRef, useState } from "react";
import { Dialog } from "primereact/dialog";

type Tone = "danger" | "warning" | "primary";

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirm?: string;
  tone?: Tone | string;
  icon?: string;
}

interface Pending extends ConfirmOptions {
  resolve: (ok: boolean) => void;
}

const FLAG: Record<Tone, [icon: string, text: string]> = {
  danger: ["ti-alert-triangle", "Permanent action"],
  warning: ["ti-info-circle", "Please confirm"],
  primary: ["ti-circle-check", "Confirm"],
};

let show: ((p: Pending) => void) | null = null;

/**
 * Promise-based confirmation: `await confirmBox({ title, message, confirm, tone, icon })` resolves true/false.
 * Destructive prompts open with Cancel focused, so pressing Enter can never delete by accident.
 */
export function confirmBox(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    if (!show) return resolve(false);
    show({ confirm: "Delete", tone: "danger", icon: "ti-trash", ...options, resolve });
  });
}

/** Mount once near the app root. */
export function ConfirmBoxHost() {
  const [pending, setPending] = useState<Pending | null>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const ok = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    show = setPending;
    return () => { show = null; };
  }, []);

  const close = (result: boolean) => {
    pending?.resolve(result);
    setPending(null);
  };

  const kind: Tone = pending?.tone === "danger" ? "danger" : pending?.tone === "warning" ? "warning" : "primary";
  const [flagIcon, flagText] = FLAG[kind];

  return (
    <Dialog
      unstyled
      visible={pending !== null}
      onHide={() => close(false)}
      showHeader={false}
      modal
      dismissableMask
      draggable={false}
      resizable={false}
      onShow={() => (kind === "danger" ? cancel.current : ok.current)?.focus()}
      pt={{ root: { className: "dlg-panel cfm dlg-sm", "data-tone": kind } as never, mask: { className: "dlg-mask" }, content: { className: "contents" } }}
    >
      <button type="button" className="cfm-x" aria-label="Close" onClick={() => close(false)}><i className="ti ti-x" /></button>
      <div className="cfm-hero" aria-hidden="true"><span className="cfm-ring" /><span className="cfm-ring cfm-ring-2" /><span className="cfm-ico"><i className={`ti ${pending?.icon}`} /></span></div>
      <div className="cfm-body">
        <span className="cfm-flag"><i className={`ti ${flagIcon}`} />{flagText}</span>
        <h3 className="cfm-title">{pending?.title}</h3>
        <p className="cfm-msg">{pending?.message}</p>
      </div>
      <div className="cfm-foot">
        <button ref={cancel} type="button" className="cfm-btn cfm-cancel" onClick={() => close(false)}>Cancel<kbd>Esc</kbd></button>
        <button ref={ok} type="button" className="cfm-btn cfm-ok" onClick={() => close(true)}><i className={`ti ${pending?.icon}`} />{pending?.confirm}</button>
      </div>
    </Dialog>
  );
}
