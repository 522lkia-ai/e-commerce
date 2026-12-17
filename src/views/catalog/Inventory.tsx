import { useReducer, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { OUTLETS, brand, db, findItem, logMove, outletName, save, skuItems, type PurchaseOrder } from "@/core/data/catalog";
import { notify } from "@/core/ui/feedback";
import { confirmBox } from "@/components/prime/ConfirmBox";
import { useSelection } from "@/hooks/useSelection";
import { download, toCSV } from "@/utils/csv";
import { moneyShort, num, plural } from "@/utils/format";
import BulkBar from "@/components/ui/BulkBar";
import Empty from "@/components/ui/Empty";
import KpiCards, { type Kpi } from "@/components/ui/KpiCards";
import Pager from "@/components/ui/Pager";
import ModuleHero from "@/components/module/ModuleHero";
import AdjustDialog from "./inventory/AdjustDialog";
import TransferDialog from "./inventory/TransferDialog";
import PoDialog, { type PoLine } from "./inventory/PoDialog";
import PoPanel, { type Suggestion } from "./inventory/PoPanel";
import { MovesTable, StockTable } from "./inventory/Tables";
import { MOVE, SORTS, buildItems, createPo, receiveStock, suggestedQty, type InvItem, type Tab } from "./inventory/data";
import FldSelect from "@/components/prime/FldSelect";

const OUTLET_TONES = ["sage", "sky", "plum", "clay"];
const persist = () => { if (!save()) notify.error("Storage is full, so this change will be lost on reload."); };

type Dlg = { kind: "adjust"; sku: string; outlet: string } | { kind: "transfer"; sku: string; from: string } | { kind: "po"; lines: PoLine[]; supplier: string } | null;

export default function Inventory() {
  "use no memo"; // reads the mutable catalog store during render
  const [params] = useSearchParams();
  const [, bump] = useReducer((x: number) => x + 1, 0);
  const [tab, setTab] = useState<Tab>("stock");
  const [outlet, setOutlet] = useState("all");
  const [qInput, setQInput] = useState(params.get("q") || "");
  const [q, setQ] = useState(params.get("q") || "");
  const stParam = params.get("state") || "";
  const [st, setSt] = useState(["ok", "low", "out", "over"].includes(stParam) ? stParam : "");
  const [catId, setCatId] = useState("");
  const [sort, setSort] = useState("name");
  const [pageRaw, setPage] = useState(1);
  const [per, setPer] = useState(10);
  const [mqInput, setMqInput] = useState("");
  const [mq, setMq] = useState("");
  const [type, setType] = useState("");
  const [dlg, setDlg] = useState<Dlg>(null);
  const selection = useSelection();
  const timer = useRef<number>(0);

  const debounced = (fn: () => void) => { window.clearTimeout(timer.current); timer.current = window.setTimeout(fn, 160); };

  /* ---------------- data ---------------- */
  const items = buildItems(outlet);
  const needle = q.trim().toLowerCase();
  const stock = items.filter((i) => {
    if (st && i.state !== st) return false;
    if (catId && i.product.catId !== catId) return false;
    return !needle || (i.name + " " + i.label + " " + i.sku).toLowerCase().includes(needle);
  }).sort(SORTS[sort]);
  const mneedle = mq.trim().toLowerCase();
  const moves = db.movements.filter((m) => (!type || m.type === type) && (!mneedle || (m.sku + " " + m.name + " " + m.ref + " " + m.note).toLowerCase().includes(mneedle)));
  const openPos = db.pos.filter((p) => p.status === "ordered");
  const onOrder = new Set(openPos.flatMap((p) => p.items).map((l) => l.sku));
  const suggestions: Suggestion[] = items.filter((i) => (i.state === "low" || i.state === "out") && i.product.status === "active")
    .map((i) => ({ i, qty: suggestedQty(i), ordered: onOrder.has(i.sku) }));

  const list = tab === "stock" ? stock : tab === "moves" ? moves : [];
  const pages = Math.max(1, Math.ceil(list.length / per));
  const page = Math.min(pageRaw, pages);
  const slice = list.slice((page - 1) * per, page * per);
  const pageStock = tab === "stock" ? (slice as InvItem[]) : [];

  /* ---------------- KPIs + outlets ---------------- */
  const units = items.reduce((s, i) => s + i.total, 0), value = items.reduce((s, i) => s + i.value, 0);
  const low = items.filter((i) => i.state === "low").length, out = items.filter((i) => i.state === "out" && i.product.status !== "archived").length;
  const incoming = openPos.reduce((s, p) => s + p.items.reduce((t, l) => t + l.qty, 0), 0);
  const kpis: Kpi[] = [
    { label: "Units on hand", value: units, icon: "ti-packages", tone: "gold", delta: plural(items.length, "SKU"), deltaTone: "chip-sky", trend: [1480, 1520, 1490, 1560, 1610, 1580, 1650], note: "Across all four outlets" },
    { label: "Stock value", text: moneyShort(value), icon: "ti-coins", tone: "sage", delta: "+4.6%", deltaIcon: "ti-trending-up", trend: [38, 40, 39, 43, 45, 44, 48], note: "Valued at cost" },
    { label: "Needs restocking", value: low + out, icon: "ti-alert-triangle", tone: "clay", delta: `${out} out`, deltaTone: out ? "chip-down" : "chip-up", trend: [6, 7, 7, 9, 8, 10, 9], note: `${low} low · ${out} out of stock` },
    { label: "Incoming stock", value: incoming, icon: "ti-truck-delivery", tone: "sky", delta: plural(openPos.length, "open PO"), deltaTone: "chip-sky", trend: [20, 60, 40, 90, 70, 110, 120], note: "Units on purchase orders" },
  ];
  const allUnits = units || 1;
  const outletCards = [{ id: "all", name: "All outlets", icon: "ti-layout-grid", units: allUnits, tone: "gold" }]
    .concat(OUTLETS.map((o, i) => ({ id: o.id as string, name: o.name, icon: o.icon, tone: OUTLET_TONES[i], units: items.reduce((s, it) => s + (it.outlets[o.id] || 0), 0) })));

  /* ---------------- actions ---------------- */
  const refresh = () => bump();
  const closeDlg = () => setDlg(null);
  const saved = () => { setDlg(null); bump(); };
  const firstSku = () => stock[0]?.sku || skuItems()[0]?.sku || "";
  const openAdjust = (sku?: string) => setDlg({ kind: "adjust", sku: sku || firstSku(), outlet: outlet !== "all" ? outlet : "main" });
  const openTransfer = (sku?: string) => setDlg({ kind: "transfer", sku: sku || firstSku(), from: outlet !== "all" ? outlet : "main" });
  const openPo = (lines?: PoLine[], supplier = "") => setDlg({ kind: "po", supplier, lines: lines && lines.length ? lines : [{ sku: firstSku(), qty: "" }] });

  const receivePo = (id: string) => {
    const po = db.pos.find((p) => p.id === id);
    if (!po) return;
    let got = 0;
    po.items.forEach((l) => {
      const it = findItem(l.sku);
      if (!it) return;
      receiveStock(l.sku, l.qty);
      got += l.qty;
      logMove({ type: "receive", sku: l.sku, name: it.name, qty: l.qty, outlet: "main", ref: po.id, note: "Supplier delivery · " + po.supplier });
    });
    po.status = "received";
        persist();
    notify.success(`${po.id} received: ${plural(got, "unit")} added to Main Store`);
    refresh();
  };
  const cancelPo = async (po: PurchaseOrder) => {
    if (!(await confirmBox({ title: `Cancel ${po.id}?`, message: `The order with ${po.supplier} will be marked cancelled. No stock is added.`, confirm: "Cancel order", tone: "warning", icon: "ti-x" }))) return;
    po.status = "cancelled";
    persist();
    notify.info(`${po.id} cancelled`);
    refresh();
  };
  const createFromSuggestions = (qty: Record<string, string>) => {
    const bySupplier = new Map<string, { sku: string; qty: number }[]>();
    Object.entries(qty).forEach(([sku, v]) => {
      const n = Math.floor(Number(v) || 0), it = findItem(sku);
      if (!it || n < 1) return;
      const sup = (brand(it.product.brandId) ? brand(it.product.brandId)!.name : "General") + " Distribution";
      (bySupplier.get(sup) || bySupplier.set(sup, []).get(sup)!).push({ sku: it.sku, qty: n });
    });
    if (!bySupplier.size) { notify.info("Enter a quantity for at least one item."); return; }
    const made = [...bySupplier].map(([sup, lines]) => createPo(sup, lines));
    persist();
    notify.success(made.length === 1 ? `${made[0].id} placed with ${made[0].supplier}` : `${made.length} purchase orders placed`);
    refresh();
  };

  const exportCsv = (rowsIn?: InvItem[]) => {
    if (tab === "moves") {
      const rows: (string | number)[][] = [["When", "Type", "SKU", "Product", "Qty", "Outlet", "To", "Reference", "Note"]];
      moves.forEach((m) => rows.push([m.t, MOVE[m.type][2], m.sku, m.name, m.qty, outletName(m.outlet), m.to ? outletName(m.to) : "", m.ref, m.note]));
      download("stock-movements.csv", toCSV(rows));
      notify.info(`Exported ${rows.length - 1} movements`);
      return;
    }
    if (tab === "po") {
      const rows: (string | number)[][] = [["PO", "Supplier", "Status", "Created", "SKU", "Item", "Qty", "Unit cost"]];
      db.pos.forEach((p) => p.items.forEach((l) => rows.push([p.id, p.supplier, p.status, p.createdAt.slice(0, 10), l.sku, l.name, l.qty, l.cost])));
      download("purchase-orders.csv", toCSV(rows));
      notify.info("Exported purchase orders");
      return;
    }
    const src = rowsIn || stock;
    const rows: (string | number)[][] = [["SKU", "Product", "Variant", ...OUTLETS.map((o) => o.name), "Total", "Reorder point", "Status", "Days of cover", "Unit cost", "Stock value"]];
    src.forEach((i) => rows.push([i.sku, i.name, i.label, ...OUTLETS.map((o) => i.outlets[o.id] || 0), i.total, i.reorder, i.state, i.cover ?? "", i.cost, i.value]));
    download("inventory.csv", toCSV(rows));
    notify.info(`Exported ${src.length} SKUs`);
  };

  const bulkAction = (act: string) => {
    const rows = stock.filter((i) => selection.has(i.key));
    if (act === "po") {
      const first = rows[0], b = first && brand(first.product.brandId);
      openPo(rows.map((i) => ({ sku: i.sku, qty: suggestedQty(i) })), b ? b.name + " Distribution" : "");
    }
    if (act === "export") exportCsv(rows);
  };

  const openCount = openPos.length;
  const tabs: [Tab, string, number][] = [["stock", "Stock levels", skuItems().length], ["moves", "Movement history", db.movements.length], ["po", "Purchase orders", openCount]];
  const reset = (n = 1) => setPage(n);

  return (
    <>
      <ModuleHero
        group="catalog" groupTo="products" current="inventory" icon="ti-building-warehouse" title="Inventory Management"
        description="Know exactly what you hold at every outlet. Adjust counts, move stock between locations, raise purchase orders, and trace every change in the movement log."
        actions={<>
          <button type="button" className="btn-soft" onClick={() => exportCsv()}><i className="ti ti-file-export" />Export</button>
          <button type="button" className="btn-soft" onClick={() => openTransfer()}><i className="ti ti-arrows-exchange" />Transfer</button>
          <button type="button" className="btn-primary btn-lg !rounded-xl font-bold shadow-lg shadow-primary/25" onClick={() => openAdjust()}><i className="ti ti-adjustments" />Adjust stock</button>
        </>}
      />

      <KpiCards items={kpis} />

      <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5" aria-label="Filter by outlet">
        {outletCards.map((c) => (
          <button key={c.id} type="button" className={`li-row tone-${c.tone} !items-start ${outlet === c.id ? "is-active" : ""}`} aria-pressed={outlet === c.id}
            onClick={() => { setOutlet(c.id); setTab("stock"); reset(); }}>
            <span className="oc-ico !size-10 !text-lg"><i className={`ti ${c.icon}`} /></span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-ink">{c.name}</p>
              <p className="text-lg font-extrabold leading-tight tabular-nums text-ink">{num(c.units)}<span className="ml-1 text-[10px] font-semibold text-muted">units</span></p>
              <div className="track mt-1.5"><span style={{ width: `${c.id === "all" ? 100 : Math.round((c.units / allUnits) * 100)}%` }} /></div>
            </div>
          </button>
        ))}
      </section>

      <section className="oc rise rise-1" aria-label="Inventory">
        <div className="space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="tabs -ml-1" role="tablist" aria-label="Inventory views">
              {tabs.map(([k, l, n]) => (
                <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? "is-active" : ""} onClick={() => { setTab(k); reset(); }}>{l}<b>{n}</b></button>
              ))}
            </div>
            <button type="button" className="btn-primary !rounded-xl !px-3.5 !py-2" hidden={tab !== "po"} onClick={() => openPo()}><i className="ti ti-plus" />New purchase order</button>
          </div>
          <div className="tb" hidden={tab !== "stock"}>
            <div className="sfld"><i className="ti ti-search" /><input type="search" className="fld" placeholder="Search product, variant or SKU…" aria-label="Search stock" autoComplete="off" value={qInput}
              onChange={(e) => { const v = e.target.value; setQInput(v); debounced(() => { setQ(v); reset(); }); }} /></div>
            <FldSelect className="fld fld-sm !w-auto" aria-label="Filter by stock status" value={st} onChange={(e) => { setSt(e.target.value); reset(); }}>
              <option value="">All statuses</option><option value="ok">In stock</option><option value="low">Low stock</option><option value="out">Out of stock</option><option value="over">Overstock</option>
            </FldSelect>
            <FldSelect className="fld fld-sm !w-auto max-w-[11rem]" aria-label="Filter by category" value={catId} onChange={(e) => { setCatId(e.target.value); reset(); }}>
              <option value="">All categories</option>{db.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </FldSelect>
            <FldSelect className="fld fld-sm !w-auto" aria-label="Sort stock" value={sort} onChange={(e) => { setSort(e.target.value); reset(); }}>
              <option value="name">Name A–Z</option><option value="stock-asc">Stock: low to high</option><option value="stock-desc">Stock: high to low</option><option value="value-desc">Value: high to low</option><option value="cover-asc">Days of cover</option>
            </FldSelect>
          </div>
          <div className="tb" hidden={tab !== "moves"}>
            <div className="sfld"><i className="ti ti-search" /><input type="search" className="fld" placeholder="Search SKU, product, reference…" aria-label="Search movements" autoComplete="off" value={mqInput}
              onChange={(e) => { const v = e.target.value; setMqInput(v); debounced(() => { setMq(v); reset(); }); }} /></div>
            <FldSelect className="fld fld-sm !w-auto" aria-label="Filter by movement type" value={type} onChange={(e) => { setType(e.target.value); reset(); }}>
              <option value="">All movements</option><option value="receive">Received</option><option value="sale">Sold</option><option value="transfer">Transfers</option><option value="adjust">Adjustments</option><option value="return">Returns</option><option value="damage">Damaged / written off</option>
            </FldSelect>
          </div>
        </div>
        <div>
          {tab === "stock" && (stock.length
            ? <StockTable rows={pageStock} outlet={outlet} selection={selection} onAdjust={openAdjust} onTransfer={openTransfer} />
            : <Empty icon="ti-packages" title="No stock matches" text="Try a different search, status or category." />)}
          {tab === "moves" && (moves.length
            ? <MovesTable rows={slice as typeof moves} />
            : <Empty icon="ti-history" title="No movements found" text="Stock changes you make will be logged here." />)}
          {tab === "po" && <PoPanel suggestions={suggestions} pos={db.pos} onCreate={createFromSuggestions} onReceive={receivePo} onCancel={cancelPo} />}
        </div>
        <div className="border-t border-line p-4 sm:px-5" hidden={tab === "po" || !list.length}>
          <Pager page={page} per={per} total={list.length} sizes={[10, 20, 50]} onChange={(s) => { setPage(s.page); setPer(s.per); }} />
        </div>
      </section>

      <BulkBar count={tab === "stock" ? selection.size : 0} actions={[{ id: "po", label: "Create purchase order", icon: "ti-file-invoice" }, { id: "export", label: "Export", icon: "ti-file-export" }]}
        onAction={bulkAction} onClear={selection.clear} />

      {dlg?.kind === "adjust" && <AdjustDialog sku={dlg.sku} outlet={dlg.outlet} onClose={closeDlg} onSaved={saved} />}
      {dlg?.kind === "transfer" && <TransferDialog sku={dlg.sku} from={dlg.from} onClose={closeDlg} onSaved={saved} />}
      {dlg?.kind === "po" && <PoDialog lines={dlg.lines} supplier={dlg.supplier} defaultSku={firstSku()} onClose={closeDlg} onSaved={() => { setDlg(null); setTab("po"); reset(); bump(); }} />}
    </>
  );
}
