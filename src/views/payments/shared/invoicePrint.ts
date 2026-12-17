import { STORE, customer, order, type Invoice } from "@/core/data/shop";
import { fmtDate, money } from "@/utils/format";
import { notify } from "@/core/ui/feedback";

const esc = (s: unknown): string => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

/** GST split of an order: CGST + SGST inside the store's state, IGST outside. */
export function taxSplit(o: { tax: number }, c?: { state: string } | null): [string, number][] {
  const intra = !c || c.state === STORE.state;
  return intra ? [["CGST @ 9%", o.tax / 2], ["SGST @ 9%", o.tax / 2]] : [["IGST @ 18%", o.tax]];
}

/** Opens the printable invoice in a new window (as the original does) and calls print(). */
export function printInvoice(inv: Invoice): void {
  const o = order(inv.orderId), c = customer(inv.customerId);
  if (!o) { notify.warn("The order for this invoice no longer exists."); return; }
  const w = window.open("", "_blank");
  if (!w) { notify.warn("Allow pop-ups to print the invoice."); return; }
  const logo = new URL(`${import.meta.env.BASE_URL}assets/img/logo.png`, window.location.origin).href;
  const a = o.ship.address;
  const rows = o.items.map((l) => `<tr><td>${esc(l.name)}<br><small>${esc(l.sku)}</small></td><td class="r">${l.qty}</td><td class="r">${money(l.price)}</td><td class="r">${money(l.price * l.qty)}</td></tr>`).join("");
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(inv.id)}</title><style>
            body{font:13px/1.5 system-ui,sans-serif;color:#2a2418;margin:2rem auto;max-width:44rem;padding:0 1rem}h1{margin:0;font-size:1.6rem}small{color:#8b7f67}
            .row{display:flex;justify-content:space-between;gap:2rem;margin-bottom:1.5rem}table{width:100%;border-collapse:collapse;margin:1rem 0}th,td{padding:.55rem .4rem;border-bottom:1px solid #ebe2cf;text-align:left;vertical-align:top}th{font-size:11px;text-transform:uppercase;color:#8b7f67}.r{text-align:right}
            .tot{margin-left:auto;width:16rem}.tot div{display:flex;justify-content:space-between;padding:.2rem 0}.tot .g{border-top:2px solid #2a2418;margin-top:.4rem;padding-top:.5rem;font-weight:800;font-size:1.05rem}.badge{display:inline-block;padding:.1rem .6rem;border-radius:99px;background:#eee;font-weight:700;text-transform:uppercase;font-size:11px}
        </style></head><body>
            <div class="row"><div><img src="${logo}" alt="" style="height:30px;display:block;margin-bottom:.5rem"><h1>${esc(STORE.name)}</h1><small>${esc(STORE.city)}, ${esc(STORE.state)} ${esc(STORE.pin)}<br>GSTIN ${esc(STORE.gstin)}</small></div><div style="text-align:right"><h1>INVOICE</h1><b>${esc(inv.id)}</b><br><span class="badge">${esc(inv.status)}</span></div></div>
            <div class="row"><div><small>Bill to</small><br><b>${esc(c ? c.name : a.name)}</b><br>${esc(a.line)}<br>${esc(a.city)}, ${esc(a.state)} ${esc(a.pin)}</div><div style="text-align:right"><small>Order</small> #${esc(o.id)}<br><small>Issued</small> ${fmtDate(inv.issuedAt)}<br><small>Due</small> ${fmtDate(inv.dueAt)} (${esc(inv.terms)})</div></div>
            <table><thead><tr><th>Item</th><th class="r">Qty</th><th class="r">Price</th><th class="r">Amount</th></tr></thead><tbody>${rows}</tbody></table>
            <div class="tot"><div><span>Subtotal</span><span>${money(o.subtotal)}</span></div>${o.discount ? `<div><span>Discount${o.coupon ? " (" + esc(o.coupon) + ")" : ""}</span><span>−${money(o.discount)}</span></div>` : ""}<div><span>Shipping</span><span>${o.shipFee ? money(o.shipFee) : "Free"}</span></div>
            <div><small>Taxable value</small><small>${money(o.total - o.tax)}</small></div>${taxSplit(o, c).map(([l, v]) => `<div><small>${l} (included)</small><small>${money(v)}</small></div>`).join("")}<div class="g"><span>Total</span><span>${money(o.total)}</span></div></div>
            <p><small>Prices include GST. Thank you for shopping with ${esc(STORE.name)}.</small></p></body></html>`);
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 300);
}
