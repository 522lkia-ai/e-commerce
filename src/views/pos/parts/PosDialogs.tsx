import type { ReactNode } from "react";
import { Dialog as PrimeDialog } from "primereact/dialog";
import type { SkuItem } from "@/core/data/catalog";
import { image_path } from "@/environment";
import { money } from "@/utils/format";
import { stockAt, type PayMethod } from "./model";

/** PrimeReact dialog hosting the template's own `<dialog class="dlg dlg-sm">` markup (pos.html #var-dlg / #rcpt-dlg). */
function DlgShell({ visible, onHide, label, children }: { visible: boolean; onHide: () => void; label: string; children: ReactNode }) {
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
      pt={{ root: { className: "dlg dlg-sm", "aria-labelledby": label } as never, mask: { className: "dlg-mask" }, content: { className: "contents" } }}
    >
      {children}
    </PrimeDialog>
  );
}

/* ---------------- variant chooser ---------------- */
export function VariantDialog({ items, outlet, onPick, onHide }: { items: SkuItem[] | null; outlet: string; onPick: (sku: string) => void; onHide: () => void }) {
  return (
    <DlgShell visible={!!items} onHide={onHide} label="var-title">
      <div className="dlg-panel">
        <div className="dlg-head">
          <p id="var-title" className="min-w-0 flex-1 truncate text-base font-extrabold text-ink">{items?.[0]?.name ?? "Choose an option"}</p>
          <button type="button" className="ibtn" aria-label="Close" onClick={onHide}><i className="ti ti-x" /></button>
        </div>
        <div id="var-list" className="dlg-body space-y-2">
          {items?.map((i) => {
            const n = stockAt(i, outlet);
            return (
              <button key={i.sku} type="button" className={`li-row ${n ? "" : "opacity-50"}`} disabled={!n} onClick={() => onPick(i.sku)}>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-ink">{i.label}</p>
                  <p className="text-[11px] text-muted">{n ? n + " in stock" : "Out of stock"}</p>
                </div>
                <b className="text-xs tabular-nums">{money(i.price)}</b>
              </button>
            );
          })}
        </div>
      </div>
    </DlgShell>
  );
}

/* ---------------- receipt ---------------- */
export interface Receipt {
  no: string;
  outlet: string;
  when: string;
  cust: string;
  lines: { key: string; name: string; label: string; qty: number; amt: number }[];
  sub: number;
  disc: number;
  tax: number;
  total: number;
  pay: PayMethod;
  change: number;
}

export function ReceiptDialog({ receipt, onHide }: { receipt: Receipt | null; onHide: () => void }) {
  const r = receipt;
  return (
    <DlgShell visible={!!r} onHide={onHide} label="rcpt-title">
      <div className="dlg-panel">
        <div className="dlg-body" id="rcpt">
          {r && (
            <>
              <div className="text-center">
                <span className="brand-word mx-auto mb-3 flex h-7 justify-center">
                  <img className="logo-for-light" src={`${image_path}/logo.png`} alt="Dreams POS" />
                  <img className="logo-for-dark" src={`${image_path}/logo-white.png`} alt="Dreams POS" />
                </span>
                <span className="oc-ico tone-sage mx-auto !size-14 !rounded-full !text-2xl"><i className="ti ti-check" /></span>
                <p className="mt-3 text-lg font-extrabold text-ink">Payment received</p>
                <p className="text-xs text-muted">{r.no} · {r.outlet} · {r.when}{r.cust ? " · " + r.cust : ""}</p>
              </div>
              <ul className="mt-4 divide-y divide-line border-y border-line text-xs">
                {r.lines.map((l) => (
                  <li key={l.key} className="flex justify-between gap-3 py-2">
                    <span className="min-w-0 truncate">{l.name}{l.label ? " · " + l.label : ""} <span className="text-muted">× {l.qty}</span></span>
                    <b className="tabular-nums">{money(l.amt)}</b>
                  </li>
                ))}
              </ul>
              <dl className="mt-3 space-y-1 text-xs">
                <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{money(r.sub)}</dd></div>
                {r.disc ? <div className="flex justify-between"><dt className="text-muted">Discount</dt><dd>−{money(r.disc)}</dd></div> : null}
                <div className="flex justify-between"><dt className="text-muted">GST included</dt><dd>{money(r.tax)}</dd></div>
                <div className="flex justify-between text-base font-extrabold"><dt>Total ({r.pay})</dt><dd>{money(r.total)}</dd></div>
                {r.pay === "Cash" && <div className="flex justify-between"><dt className="text-muted">Change</dt><dd>{money(r.change)}</dd></div>}
              </dl>
            </>
          )}
        </div>
        <div className="dlg-foot">
          <button type="button" className="btn-soft" id="rcpt-print" onClick={() => window.print()}><i className="ti ti-printer" />Print</button>
          <button type="button" className="btn-primary !rounded-xl !px-3.5 !py-2" onClick={onHide}><i className="ti ti-plus" />New sale</button>
        </div>
      </div>
    </DlgShell>
  );
}
