"use no memo";
import { useEffect, useState } from "react";
import { Chip, ListPage, type FormField, type FormValues } from "@/components/shop";
import Thumb from "@/components/ui/Thumb";
import { db, type FlashItem, type FlashSale } from "@/core/data/shop";
import { fmtDateTime, money, moneyShort, num, pct } from "@/utils/format";
import { DAYMS, N, PROD_OPTS, S, by, dupName, fromLocal, newId, prodOf, toLocal, trail } from "./shared/helpers";
import { TrackBar } from "./shared/parts";

const statusAt = (f: FlashSale, t = Date.now()): FlashSale["status"] => (t > +new Date(f.endsAt) ? "ended" : t < +new Date(f.startsAt) ? "scheduled" : "live");
function syncFlash(): FlashSale[] {
  const t = Date.now();
  db.flashSales.forEach((f) => { f.status = statusAt(f, t); });
  return db.flashSales;
}
const fsUnits = (f: FlashSale) => ({ qty: f.items.reduce((s, i) => s + i.qty, 0), sold: f.items.reduce((s, i) => s + i.sold, 0) });
const fsRevenue = (f: FlashSale) => f.items.reduce((s, i) => s + i.sold * i.salePrice, 0);
function fsOff(i: FlashItem) { const p = prodOf(i.productId); return p && p.price > i.salePrice ? Math.round((1 - i.salePrice / p.price) * 100) : 0; }
function countdownText(f: FlashSale, now = Date.now()) {
  const target = +new Date(f.status === "scheduled" ? f.startsAt : f.endsAt), ms = target - now;
  if (f.status === "ended") { const d = Math.floor(-ms / DAYMS), h = Math.floor(-ms / 36e5); return d >= 1 ? `Ended ${d}d ago` : `Ended ${Math.max(h, 0)}h ago`; }
  const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const t = d ? `${d}d ${h}h ${String(m).padStart(2, "0")}m` : `${h}h ${String(m).padStart(2, "0")}m ${String(sec).padStart(2, "0")}s`;
  return (f.status === "scheduled" ? "Starts in " : "Ends in ") + t;
}
const TONE_OPTS: [string, string][] = [["gold", "Gold"], ["sky", "Blue"], ["sage", "Green"], ["clay", "Orange"], ["plum", "Purple"]];

/** Live countdown: ticks every second; when the sale crosses its start or end it asks the list to refresh (new tab counts). */
function Countdown({ f, onFlip }: { f: FlashSale; onFlip: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const flipped = statusAt(f, now) !== f.status;
  useEffect(() => { if (flipped) onFlip(); }, [flipped, onFlip]);
  return <span className="tabular-nums" data-cd={f.id}>{countdownText(f, now)}</span>;
}

const fields = (): FormField[] => {
  const f: FormField[] = [
    { id: "name", label: "Sale name", required: true, maxlength: 50, placeholder: "e.g. Midnight audio drop" },
    { id: "tone", label: "Accent colour", type: "select", options: TONE_OPTS },
    { id: "banner", label: "Banner text", span: 2, maxlength: 90, placeholder: "Shown on the storefront" },
    { id: "startsAt", label: "Starts", type: "datetime-local", required: true },
    { id: "endsAt", label: "Ends", type: "datetime-local", required: true },
  ];
  for (let k = 0; k < 3; k++) {
    f.push(
      { type: "heading", id: "h" + k, label: `Product ${k + 1}${k ? " (optional)" : ""}` },
      { id: "p" + k, label: "Product", type: "select", options: () => [["", "None"], ...PROD_OPTS()], emptyOption: true, span: 2 },
      { id: "s" + k, label: "Sale price", type: "number", min: 1, prefix: "₹" },
      { id: "q" + k, label: "Units available", type: "number", min: 1 },
    );
  }
  return f;
};
const validate = (v: FormValues) => {
  const e: Record<string, string> = {};
  if (v.startsAt && v.endsAt && S(v.endsAt) <= S(v.startsAt)) e.endsAt = "The end must be after the start.";
  if (!v.p0 && !v.p1 && !v.p2) e.p0 = "Pick at least one product.";
  for (let k = 0; k < 3; k++) if (v["p" + k]) {
    const p = prodOf(S(v["p" + k]));
    if (!v["s" + k]) e["s" + k] = "Enter a sale price."; else if (p && N(v["s" + k]) >= p.price) e["s" + k] = `Must be below ${money(p.price)}.`;
    if (!v["q" + k]) e["q" + k] = "Enter the units available.";
  }
  return e;
};
const toValues = (f: FlashSale): FormValues => {
  const o: FormValues = { name: f.name, banner: f.banner, tone: f.tone, startsAt: toLocal(f.startsAt), endsAt: toLocal(f.endsAt) };
  f.items.slice(0, 3).forEach((i, k) => { o["p" + k] = i.productId; o["s" + k] = i.salePrice; o["q" + k] = i.qty; });
  return o;
};
function saveSale(v: FormValues, f: FlashSale | null): string {
  const items: FlashItem[] = [];
  for (let k = 0; k < 3; k++) if (v["p" + k]) {
    const pid = S(v["p" + k]), old = f?.items.find((i) => i.productId === pid);
    items.push({ productId: pid, salePrice: N(v["s" + k]), qty: N(v["q" + k]), sold: old ? Math.min(old.sold, N(v["q" + k])) : 0 });
  }
  const data = { name: S(v.name), banner: S(v.banner), tone: S(v.tone), startsAt: fromLocal(S(v.startsAt)), endsAt: fromLocal(S(v.endsAt)), items };
  if (f) { Object.assign(f, data); return `“${data.name}” updated`; }
  db.flashSales.unshift({ id: newId("fs"), status: "scheduled", createdAt: new Date().toISOString(), ...data });
  return `“${data.name}” scheduled`;
}

/** Flash Sales (/flash-sales): card grid with live countdowns, end now, duplicate, schedule/edit form with up to three products. */
export default function FlashSales() {
  return (
    <ListPage<FlashSale>
      group="marketing" current="flashSales" title="Flash Sales" groupTo="coupons" icon="ti-bolt"
      description="Time-limited price drops with a live countdown. Allocate units per product and watch the stock sell through."
      pageKey="flash-sales" noun="flash sale" rows={syncFlash} searchPlaceholder="Search flash sales…" addLabel="New flash sale"
      cardGrid="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
      empty={{ icon: "ti-bolt-off", title: "No flash sales found", text: "Schedule a time-limited sale to create urgency." }}
      kpis={(all) => {
        const live = all.filter((f) => f.status === "live"), sold = all.reduce((s, f) => s + fsUnits(f).sold, 0);
        return [
          { label: "Live now", value: live.length, icon: "ti-bolt", tone: "clay", delta: live.length ? "On the storefront" : "Nothing live", deltaTone: live.length ? "chip-up" : "chip-muted", note: `${all.length} flash sales in total` },
          { label: "Scheduled", value: all.filter((f) => f.status === "scheduled").length, icon: "ti-calendar-event", tone: "sky", note: "Coming up" },
          { label: "Units sold", value: sold, icon: "ti-shopping-bag", tone: "sage", trend: trail(sold), note: "Across all flash sales" },
          { label: "Flash revenue", text: moneyShort(all.reduce((s, f) => s + fsRevenue(f), 0)), icon: "ti-coins", tone: "gold", trend: trail(60), note: "At sale prices" },
        ];
      }}
      tabs={[["live", "Live", (r) => r.status === "live"], ["scheduled", "Scheduled", (r) => r.status === "scheduled"], ["ended", "Ended", (r) => r.status === "ended"]]}
      sorts={{ start: ["Start date", by((r) => r.startsAt)], sold: ["Most units sold", by((r) => fsUnits(r).sold)], rev: ["Highest revenue", by(fsRevenue)], name: ["Name A–Z", by((r) => r.name, 1)] }}
      search={(r) => `${r.name} ${r.banner} ${r.items.map((i) => prodOf(i.productId)?.name).join(" ")}`}
      card={(f, actions, api) => {
        const u = fsUnits(f);
        return (
          <article className={`oc oc-hover flex flex-col p-5 tone-${f.tone} ${f.status === "ended" ? "opacity-80" : ""}`} data-id={f.id}>
            <div className="flex items-start gap-3">
              <span className="oc-ico"><i className="ti ti-bolt" /></span>
              <div className="min-w-0 flex-1"><h3 className="truncate text-sm font-extrabold text-ink">{f.name}</h3><p className="line-clamp-1 text-[11px] text-muted">{f.banner}</p></div>
              <Chip kind="state" status={f.status} />
            </div>
            <p className="mt-3 flex items-center gap-1.5 rounded-xl bg-surface-2 px-3 py-2 text-xs font-bold text-ink">
              <i className="ti ti-clock-hour-4" style={{ color: "var(--tone)" }} /><Countdown f={f} onFlip={api.refresh} />
            </p>
            <ul className="mt-3 space-y-2">
              {f.items.map((i) => {
                const p = prodOf(i.productId);
                return (
                  <li key={i.productId} className="flex items-center gap-2.5">
                    <Thumb image={p?.image} tone={p?.tone || "gold"} icon={p?.icon || "ti-package"} size="2.2rem" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-ink">{p?.name || "Removed product"}</p>
                      <p className="text-[11px] text-muted"><b className="text-ink">{money(i.salePrice)}</b> <s>{money(p ? p.price : i.salePrice)}</s> <span className="font-bold text-emerald-700">-{fsOff(i)}%</span></p>
                    </div>
                    <span className="text-right text-[11px] tabular-nums text-muted">{i.sold}/{i.qty}</span>
                  </li>
                );
              })}
            </ul>
            <div className="mt-4">
              <div className="mb-1 flex justify-between text-[11px] text-muted"><span>{num(u.sold)} of {num(u.qty)} units sold</span><b className="text-ink">{pct(u.sold, u.qty)}%</b></div>
              <TrackBar p={pct(u.sold, u.qty)} />
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
              <span className="text-[11px] text-muted">{fmtDateTime(f.startsAt)} → {fmtDateTime(f.endsAt)}</span>{actions}
            </div>
          </article>
        );
      }}
      actions={[
        {
          id: "end", icon: "ti-player-stop", label: "End now", when: (f) => f.status === "live",
          run: async (f, api) => {
            if (!(await api.confirm({ title: `End “${f.name}” now?`, message: "Prices return to normal straight away.", confirm: "End sale", tone: "warning", icon: "ti-player-stop" }))) return;
            f.endsAt = new Date().toISOString();
            api.done("Flash sale ended", "info");
          },
        },
        {
          id: "dup", icon: "ti-copy", label: "Duplicate",
          run: (f, api) => {
            const len = +new Date(f.endsAt) - +new Date(f.startsAt), start = Date.now() + DAYMS;
            db.flashSales.unshift({ ...f, id: newId("fs"), name: dupName(f.name), startsAt: new Date(start).toISOString(), endsAt: new Date(start + len).toISOString(), items: f.items.map((i) => ({ ...i, sold: 0 })), createdAt: new Date().toISOString() });
            api.done("Duplicated as a scheduled sale");
          },
        },
      ]}
      form={{
        title: (f) => (f ? "Edit flash sale" : "New flash sale"), sub: () => "A time-limited sale on up to three products.", icon: "ti-bolt", size: "lg",
        add: "Schedule sale", canEdit: (f) => f.status !== "ended", fields, validate,
        defaults: () => ({ tone: "clay", startsAt: toLocal(new Date(Date.now() + 36e5).toISOString()), endsAt: toLocal(new Date(Date.now() + 25 * 36e5).toISOString()) }),
        toValues, save: saveSale,
      }}
      del={{ title: (f) => `Delete “${f.name}”?`, confirm: "Delete sale", run: (f) => { db.flashSales = db.flashSales.filter((x) => x.id !== f.id); return "Flash sale deleted"; } }}
      csv={{ file: "flash-sales.csv", head: ["Name", "Status", "Starts", "Ends", "Products", "Units available", "Units sold", "Revenue"], row: (f) => [f.name, f.status, f.startsAt, f.endsAt, f.items.length, fsUnits(f).qty, fsUnits(f).sold, fsRevenue(f)] }}
    />
  );
}
