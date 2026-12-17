import { useEffect, useReducer, useRef, useState, type KeyboardEvent } from "react";
import { Link } from "react-router-dom";
import { all_routes } from "@/routes/all_routes";
import { cat, db, findItem, img, logMove, OUTLETS, save, skuItems } from "@/core/data/catalog";
import { notify } from "@/core/ui/feedback";
import { confirmBox } from "@/components/prime/ConfirmBox";
import FldSelect from "@/components/prime/FldSelect";
import Thumb from "@/components/ui/Thumb";
import { fmtDateTime, money, moneyShort, num } from "@/utils/format";
import {
  counterStats, demoCart, LOGO_NOTE, lines as cartLines, outletOf, productCards, quickCash, receiptNo, sellable, stockAt, totals,
  type Cart, type DiscType, type PayMethod,
} from "./parts/model";
import { ReceiptDialog, VariantDialog, type Receipt } from "./parts/PosDialogs";
import type { SkuItem } from "@/core/data/catalog";

const PAY_METHODS: [PayMethod, string][] = [["Cash", "ti-cash"], ["Card", "ti-credit-card"], ["UPI", "ti-qrcode"]];
const items = (n: number) => `${n} item${n === 1 ? "" : "s"}`;
const clockNow = () => new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });

/** POS terminal (pos.html + script.js M_pos): catalogue grid, cart, discount, payment and receipt. */
export default function Pos() {
  "use no memo"; // reads the mutable catalog store (stock, movement log) during render
  const [, bump] = useReducer((x: number) => x + 1, 0);
  const [outlet, setOutlet] = useState("main");
  const [catId, setCatId] = useState("");
  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");
  const [cart, setCart] = useState<Cart>(() => demoCart("main"));
  const [dt, setDt] = useState<DiscType>("pct");
  const [disc, setDisc] = useState("");
  const [pay, setPay] = useState<PayMethod>("Cash");
  const [tender, setTender] = useState("");
  const [tenderBad, setTenderBad] = useState(false);
  const [cust, setCust] = useState("");
  const [variants, setVariants] = useState<SkuItem[] | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [clock, setClock] = useState(clockNow);
  const [away, setAway] = useState(false);
  const qRef = useRef<HTMLInputElement>(null);
  const tenderRef = useRef<HTMLInputElement>(null);
  const saleRef = useRef<HTMLElement>(null);
  const chargeRef = useRef<() => void>(() => {});

  // search is debounced like the original (140 ms)
  useEffect(() => { const t = setTimeout(() => setQ(qInput), 140); return () => clearTimeout(t); }, [qInput]);
  useEffect(() => { const t = setInterval(() => setClock(clockNow()), 15000); return () => clearInterval(t); }, []);
  // phones: the "View sale" bar steps aside while the sale panel itself is on screen
  useEffect(() => {
    const el = saleRef.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([en]) => setAway(en.isIntersecting), { threshold: 0.1 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  // "/" jumps to search (like most tills); F9 charges the sale
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable;
      if (e.key === "/" && !typing) { e.preventDefault(); qRef.current?.focus(); }
      if (e.key === "F9" && !document.querySelector(".dlg-mask")) { e.preventDefault(); chargeRef.current(); }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const o = outletOf(outlet);
  const list = productCards(catId, q, outlet);
  const ls = cartLines(cart);
  const t = totals(ls, disc, dt);
  const tenderN = Number(tender) || 0;
  const stats = counterStats();
  const rno = receiptNo();
  const inCart = new Map<string, number>();
  ls.forEach((l) => inCart.set(l.it.product.id, (inCart.get(l.it.product.id) || 0) + l.qty));
  const catCount = (id: string) => sellable().filter((p) => !id || p.catId === id).length;

  /* ---------------- cart ---------------- */
  function add(sku: string) {
    const it = findItem(sku);
    if (!it) return;
    const have = cart.get(sku) || 0;
    if (have + 1 > stockAt(it, outlet)) { notify.warn(`Only ${stockAt(it, outlet)} of “${it.name}${it.label ? " · " + it.label : ""}” at ${o.name}.`); return; }
    setCart(new Map(cart).set(sku, have + 1));
  }
  function pick(id: string) {
    const its = skuItems().filter((i) => i.product.id === id);
    if (its.length === 1) { add(its[0].sku); return; }
    setVariants(its);
  }
  function step(sku: string, d: number) {
    const n = (cart.get(sku) || 0) + d, it = findItem(sku);
    const next = new Map(cart);
    if (n <= 0) next.delete(sku);
    else if (it && n > stockAt(it, outlet)) { notify.warn("No more stock at this outlet."); return; }
    else next.set(sku, n);
    setCart(next);
  }
  function reset() { setCart(new Map()); setDisc(""); setTender(""); setCust(""); setTenderBad(false); }

  /* ---------------- checkout ---------------- */
  function charge() {
    if (!t.count) return;
    if (pay === "Cash" && tenderN < t.total) { setTenderBad(true); tenderRef.current?.focus(); notify.warn("Cash received is less than the total."); return; }
    const bad = ls.find((l) => l.qty > stockAt(l.it, outlet));
    if (bad) { notify.warn(`Stock changed for “${bad.it.name}”. Adjust the quantity.`); bump(); return; }
    const no = rno, name = cust.trim();
    ls.forEach(({ it, qty }) => {
      it.outlets[outlet] -= qty;
      it.product.sold = (it.product.sold || 0) + qty;
      logMove({ type: "sale", sku: it.sku, name: it.name, qty: -qty, outlet, ref: no, note: LOGO_NOTE + (name ? " · " + name : ""), by: "POS" });
    });
    if (!save()) notify.error("Browser storage is full, so this sale will not persist.");
    setReceipt({
      no, outlet: o.name, when: fmtDateTime(new Date()), cust: name,
      lines: ls.map(({ it, qty }) => ({ key: it.sku, name: it.name, label: it.label, qty, amt: it.price * qty })),
      sub: t.sub, disc: t.disc, tax: t.tax, total: t.total, pay, change: tenderN - t.total,
    });
    reset(); bump();
  }
  useEffect(() => { chargeRef.current = charge; });

  /* ---------------- wiring ---------------- */
  function changeOutlet(id: string) {
    setOutlet(id); setCart(new Map());
    notify.info(`Selling from ${outletOf(id).name}. Cart cleared.`);
  }
  function onSearchKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    const v = e.currentTarget.value.trim().toLowerCase();
    const hit = skuItems().find((i) => i.sku.toLowerCase() === v);
    if (hit) { add(hit.sku); setQInput(""); setQ(""); }
    else if (list.length === 1) pick(list[0].p.id);
  }
  async function clearCart() {
    if (!cart.size) return;
    if (!(await confirmBox({ title: "Clear the cart?", message: "All items in this sale will be removed.", confirm: "Clear cart" }))) return;
    reset(); notify.info("Cart cleared");
  }

  const statRows: [string, string, string, string][] = [
    ["Sales · 7 days", moneyShort(stats.amt), "ti-trending-up", "sage"],
    ["Bills", num(stats.bills), "ti-receipt", "gold"],
    ["Items sold", num(stats.items), "ti-package", "sky"],
    ["Avg bill", stats.bills ? moneyShort(stats.amt / stats.bills) : "—", "ti-chart-pie", "plum"],
  ];
  const quick = quickCash(t.total);
  const short = pay === "Cash" && tenderN > 0 && tenderN < t.total;

  return (
    <>
      <div className="pos-wrap">
        {/* ================= Catalogue ================= */}
        <section className="pos-main" aria-label="Products">
          {/* terminal bar: where we are, today's counter figures, outlet + clock */}
          <div className="oc welcome pos-bar">
            <span className="welcome-orb" aria-hidden="true" />
            <div className="pos-bar-id">
              <span className="hero-ico"><i className="ti ti-cash-register" /></span>
              <div className="min-w-0">
                <nav className="crumbs" aria-label="Breadcrumb"><Link to={all_routes.index}>Dashboard</Link><i className="ti ti-chevron-right" /><b>POS Terminal</b></nav>
                <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-ink">POS <span className="gold-text">Terminal</span></h1>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-muted"><span className="pos-live"><i aria-hidden="true" />Counter open</span><span id="pos-where">{`${o.name} · ${o.place}`}</span><span aria-hidden="true">·</span><span>Cashier: Admin</span></p>
              </div>
            </div>
            <dl id="pos-stats" className="pos-stats" aria-label="Counter sales, last 7 days">
              {statRows.map(([label, value, icon, tone]) => (
                <div key={label} className={`pos-stat tone-${tone}`}><dt><i className={`ti ${icon}`} />{label}</dt><dd>{value}</dd></div>
              ))}
            </dl>
            <div className="pos-bar-tools">
              <label className="sr-only" htmlFor="outlet">Outlet</label>
              <FldSelect id="outlet" className="fld fld-sm !w-auto" value={outlet} onChange={(e) => changeOutlet(e.target.value)}>
                {OUTLETS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </FldSelect>
              <span className="glass-chip tabular-nums"><i className="ti ti-clock" /><span id="clock">{clock}</span></span>
            </div>
          </div>

          {/* search / scan */}
          <div className="pos-search">
            <i className="ti ti-search" aria-hidden="true" />
            <input ref={qRef} id="q" type="search" placeholder="Search products or scan a barcode / SKU" aria-label="Search products or scan a SKU" autoComplete="off"
              value={qInput} onChange={(e) => setQInput(e.target.value)} onKeyDown={onSearchKey} />
            <kbd className="pos-kbd" title="Press / to search">/</kbd>
            <button type="button" className="pos-scan" id="scan-btn" aria-label="Scan a barcode"
              onClick={() => { qRef.current?.focus(); notify.info("Scanner ready. Scan a barcode, or type a SKU and press Enter."); }}>
              <i className="ti ti-barcode" /><span className="hidden sm:inline">Scan</span>
            </button>
          </div>

          <div id="cats" className="pill-scroll" role="group" aria-label="Categories">
            <button type="button" className="vchip" aria-pressed={catId === ""} onClick={() => setCatId("")}>All<b className="pos-cat-n">{catCount("")}</b></button>
            {db.categories.filter((c) => c.status === "active" && catCount(c.id)).map((c) => (
              <button key={c.id} type="button" className={`vchip tone-${c.tone}`} aria-pressed={catId === c.id} onClick={() => setCatId(c.id)}>
                <i className={`ti ${c.icon}`} style={{ color: "var(--tone)" }} />{c.name}<b className="pos-cat-n">{catCount(c.id)}</b>
              </button>
            ))}
          </div>

          <div id="grid" className="pos-grid" aria-live="polite">
            {list.length ? list.map(({ p, its, stock, from, multi }) => {
              const st = stock === 0 ? "out" : stock <= p.reorder ? "low" : "ok", c = cat(p.catId), n = inCart.get(p.id) || 0, src = img(p.image);
              return (
                <button key={p.id} type="button" className={`pos-tile${stock ? "" : " is-out"}${n ? " in-cart" : ""}`} disabled={!stock} onClick={() => pick(p.id)}
                  aria-label={`${p.name}, ${money(from)}, ${stock ? stock + " in stock" : "out of stock"}`}>
                  <span className={`pos-tile-media tone-${p.tone}`}>
                    {src ? <img src={src} alt="" loading="lazy" /> : <i className={`ti ${p.icon}`} />}
                    <span className={`pos-stock is-${st}`}>{stock ? num(stock) + " left" : "Out of stock"}</span>
                    <span className="pos-incart" hidden={!n}>{n ? "×" + n : ""}</span>
                  </span>
                  <span className="pos-tile-body">
                    <span className="pos-tile-cat">{c ? c.name : ""}{multi ? ` · ${its.length} options` : ""}</span>
                    <b className="pos-tile-name">{p.name}</b>
                    <span className="pos-tile-foot"><span className="pos-price">{multi && <small>From</small>}{money(from)}</span><span className="pos-add" aria-hidden="true"><i className="ti ti-plus" /></span></span>
                  </span>
                </button>
              );
            }) : <p className="pos-none"><i className="ti ti-search-off" />No products match “{q}”.</p>}
          </div>
        </section>

        {/* ================= Current sale ================= */}
        <div className="pos-side">
          <aside ref={saleRef} className="oc pos-cart" id="pos-sale" aria-label="Current sale">
            <div className="pos-cart-head">
              <span className="pos-cart-ico"><i className="ti ti-shopping-bag" /></span>
              <div className="min-w-0 flex-1">
                <div className="pos-cart-title"><h2 className="oc-title">Current sale</h2><span className="pos-cart-n" id="pos-count">{items(t.count)}</span></div>
                <p className="truncate text-[11px] text-muted" id="receipt-no">Receipt {rno}</p>
              </div>
              <button type="button" className="pos-clear" id="clear" onClick={clearCart}><i className="ti ti-trash" />Clear</button>
            </div>

            <div className="pos-cust">
              <i className="ti ti-user" aria-hidden="true" />
              <input id="cust" placeholder="Walk-in customer · add a name" maxLength={40} aria-label="Customer name" value={cust} onChange={(e) => setCust(e.target.value)} />
            </div>

            {/* one grid per line: photo | name + line total / variant · unit price + stepper. At quantity 1 the minus becomes a bin */}
            <ul id="lines" className="pos-lines" aria-label="Cart items">
              {ls.length ? ls.map(({ it, qty }) => (
                <li key={it.sku} className="pos-line" data-sku={it.sku}>
                  <Thumb image={it.product.image} tone={it.product.tone || "gold"} icon={it.product.icon || "ti-package"} size="2.9rem" />
                  <p className="pos-line-name">{it.name}</p><b className="pos-line-amt">{money(it.price * qty)}</b>
                  <p className="pos-line-meta">{it.label ? it.label + " · " : ""}{money(it.price)} each</p>
                  <div className="pos-qty">
                    {qty === 1
                      ? <button type="button" className="is-rm" aria-label={`Remove ${it.name}`} onClick={() => step(it.sku, -1)}><i className="ti ti-trash" /></button>
                      : <button type="button" aria-label="One less" onClick={() => step(it.sku, -1)}><i className="ti ti-minus" /></button>}
                    <b>{qty}</b>
                    <button type="button" aria-label="One more" onClick={() => step(it.sku, 1)}><i className="ti ti-plus" /></button>
                  </div>
                </li>
              )) : (
                <li className="pos-empty"><span className="pos-empty-ico"><i className="ti ti-scan" /></span><p className="text-sm font-bold text-ink">Ready for the next sale</p><p>Scan a barcode or tap a product to start.</p></li>
              )}
            </ul>

            <div className="pos-pay-box">
              <dl className="pos-sum"><div><dt>Subtotal</dt><dd id="s-sub">{money(t.sub)}</dd></div><div><dt>GST included</dt><dd id="s-tax">{money(t.tax)}</dd></div></dl>

              <div className="pos-disc">
                <label htmlFor="disc"><i className="ti ti-discount-2" />Discount</label>
                <span className="pos-disc-amt" id="s-disc" hidden={!t.disc}>−{money(t.disc)}</span>
                <input id="disc" type="number" min="0" className="tabular-nums" placeholder="0" inputMode="decimal" value={disc} onChange={(e) => setDisc(e.target.value)} />
                <div className="seg" role="group" aria-label="Discount type">
                  {(["pct", "amt"] as DiscType[]).map((d) => (
                    <button key={d} type="button" className={dt === d ? "is-active" : undefined} aria-pressed={dt === d} onClick={() => setDt(d)}>{d === "pct" ? "%" : "₹"}</button>
                  ))}
                </div>
              </div>

              <div className="pos-methods" role="radiogroup" aria-label="Payment method">
                {PAY_METHODS.map(([m, icon]) => (
                  <label key={m} className="pos-method"><input type="radio" name="pay" value={m} checked={pay === m} onChange={() => setPay(m)} /><i className={`ti ${icon}`} />{m}</label>
                ))}
              </div>

              <div id="cash-row" className="pos-cash" hidden={pay !== "Cash"}>
                <div className="pos-tender">
                  <div className="pos-tender-l">
                    <label htmlFor="tender">Cash received</label>
                    <p id="change" className={`pos-change${short ? " is-short" : ""}`} aria-live="polite">
                      {pay === "Cash" && tenderN ? (tenderN >= t.total ? `Change due: ${money(tenderN - t.total)}` : `Short by ${money(t.total - tenderN)}`) : ""}
                    </p>
                  </div>
                  <span aria-hidden="true">₹</span>
                  <input ref={tenderRef} id="tender" type="number" min="0" className={`tabular-nums${tenderBad ? " is-invalid" : ""}`} placeholder="0" inputMode="decimal"
                    value={tender} onChange={(e) => { setTenderBad(false); setTender(e.target.value); }} />
                </div>
                <div id="quick-cash" className="pos-quick" role="group" aria-label="Quick cash amounts">
                  {quick.map((v, i) => <button key={v} type="button" onClick={() => { setTender(String(v)); setTenderBad(false); }}>{i ? money(v) : "Exact"}</button>)}
                </div>
              </div>

              {/* the total and the charge action are one bar: the amount to collect is always the biggest thing in the panel */}
              <button type="button" id="charge" className="pos-charge" disabled={!t.count} onClick={charge}>
                <span className="pos-charge-sum"><small>Total payable</small><b id="s-total">{money(t.total)}</b></span>
                <span className="pos-charge-go">Charge<kbd>F9</kbd><i className="ti ti-arrow-right" aria-hidden="true" /></span>
              </button>
            </div>
          </aside>
        </div>
      </div>

      {/* phones: the sale panel sits below the catalogue, so a sticky bar shows the running total and jumps to it */}
      <a href="#pos-sale" className={`pos-mbar${away ? " is-away" : ""}`} id="pos-mbar" hidden={!t.count}>
        <span className="pos-mbar-ico"><i className="ti ti-shopping-bag" /></span>
        <span className="min-w-0 flex-1"><b id="pos-mbar-total">{money(t.total)}</b><small id="pos-mbar-count">{items(t.count)} in this sale</small></span>
        <span className="pos-mbar-go">View sale<i className="ti ti-arrow-down" /></span>
      </a>

      <VariantDialog items={variants} outlet={outlet} onHide={() => setVariants(null)} onPick={(sku) => { add(sku); setVariants(null); }} />
      <ReceiptDialog receipt={receipt} onHide={() => setReceipt(null)} />
    </>
  );
}
