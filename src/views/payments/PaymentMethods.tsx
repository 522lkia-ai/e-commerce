"use no memo";
import { Chip, ListPage, Metric, lastDays, type FormField } from "@/components/shop";
import Switch from "@/components/ui/Switch";
import { db, type PaymentMethod } from "@/core/data/shop";
import { notify } from "@/core/ui/feedback";
import { money, moneyShort, num, pct } from "@/utils/format";
import { recent, sum } from "./shared/helpers";

const TONE: Record<string, string> = { upi: "sage", card: "sky", netbanking: "plum", wallet: "gold", cod: "clay", cash: "sage", giftcard: "plum" };
const stats = (m: PaymentMethod) => {
  const ts = db.txns.filter((t) => t.method === m.id && recent(t.at)), ok = ts.filter((t) => t.status === "success");
  return { vol: sum(ok, (t) => t.amount), n: ok.length, rate: pct(ok.length, ts.filter((t) => ["success", "failed"].includes(t.status)).length) };
};

const fields = (m: PaymentMethod | null): FormField[] => [
  { id: "gateway", label: "Gateway", required: true, maxlength: 40 }, { id: "feePct", label: "Fee percentage", type: "number", suffix: "%", min: 0, max: 10, required: true },
  { id: "feeFixed", label: "Fixed fee per payment", type: "number", prefix: "₹", min: 0, required: true }, { id: "minAmount", label: "Minimum order amount", type: "number", prefix: "₹", min: 0, required: true },
  { id: "maxAmount", label: "Maximum order amount", type: "number", prefix: "₹", min: 1, required: true },
  ...(m && m.id === "cod" ? [{ id: "codLimit", label: "COD limit", type: "number", prefix: "₹", min: 1, hint: "Orders above this must be prepaid." } as FormField] : []),
  { id: "desc", label: "Description", type: "textarea", max: 140, rows: 2 },
  { id: "enabled", label: "Enabled at checkout", type: "switch" }, { id: "sandbox", label: "Sandbox mode", type: "switch", hint: "Test payments only. No real money moves." },
];

/** Payment Methods (/payment-methods): card grid with enable switch and edit form (fees, limits, sandbox). */
export default function PaymentMethods() {
  return (
    <div className="space-y-5 [&_#add-btn]:hidden">
      <ListPage<PaymentMethod>
        group="payments" current="paymentMethods" title="Payment Methods" groupTo="transactions" icon="ti-credit-card"
        description="Choose how customers can pay at checkout and at the counter. Set fees and limits for each method and switch them on or off."
        pageKey="methods" noun="payment method" searchPlaceholder="Search payment methods…"
        rows={() => db.paymentMethods}
        search={(m) => m.label + " " + m.gateway}
        cardGrid="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 px-4 pb-5 sm:px-5"
        kpis={(all) => {
          const on = all.filter((m) => m.enabled), top = all.map((m) => [m, stats(m).vol] as const).sort((a, b) => b[1] - a[1])[0];
          const paid = on.filter((m) => m.feePct);
          return [
            { label: "Enabled methods", value: on.length, icon: "ti-credit-card", tone: "gold", delta: `${all.length - on.length} off`, deltaTone: "chip-muted", trend: [4, 4, 5, 5, 5, 6, on.length], note: `of ${all.length} available` },
            { label: "Volume · 30d", text: moneyShort(sum(all, (m) => stats(m).vol)), icon: "ti-arrows-exchange", tone: "sage", trend: lastDays(8, db.txns.filter((t) => t.status === "success"), (t) => t.at, (t) => t.amount), note: "Across every method" },
            { label: "Avg. fee", text: (paid.reduce((s, m) => s + m.feePct, 0) / (paid.length || 1)).toFixed(2) + "%", icon: "ti-percentage", tone: "sky", note: "Of enabled paid methods" },
            { label: "Top method", text: top ? top[0].label : "—", icon: "ti-trophy", tone: "plum", delta: top ? moneyShort(top[1]) : "", deltaTone: "chip-gold", note: "By 30-day volume" },
          ];
        }}
        tabs={[["on", "Enabled", (m) => m.enabled], ["off", "Disabled", (m) => !m.enabled]]}
        sorts={{
          order: ["Display order", (a, b) => a.order - b.order],
          volume: ["Highest volume", (a, b) => stats(b).vol - stats(a).vol],
          fee: ["Lowest fee", (a, b) => a.feePct - b.feePct],
        }}
        card={(m, actions, api) => {
          const s = stats(m);
          return (
            <article className={`oc oc-hover flex flex-col p-5 ${m.enabled ? "" : "opacity-75"}`} data-id={m.id}>
              <div className="flex items-start gap-3">
                <span className={`oc-ico tone-${TONE[m.id] || "gold"} !size-11 !text-xl`}><i className={`ti ${m.icon}`} /></span>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-extrabold text-ink">{m.label}</h3>
                  <p className="truncate text-[11px] text-muted">{m.gateway}{m.sandbox ? <> · <span className="font-semibold text-amber-600">Sandbox</span></> : null}</p>
                </div>
                <Chip kind="state" status={m.enabled ? "active" : "inactive"} />
              </div>
              <p className="mt-3 line-clamp-2 min-h-[2rem] text-[11.5px] leading-snug text-muted">{m.desc}</p>
              <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                <Metric label="Volume · 30d" value={moneyShort(s.vol)} tone="sage" /><Metric label="Payments" value={num(s.n)} tone="gold" /><Metric label="Success" value={s.n ? s.rate + "%" : "—"} tone="sky" />
              </dl>
              <p className="mt-3 text-[11px] text-muted">
                Fee <b className="text-ink">{m.feePct}%{m.feeFixed ? " + " + money(m.feeFixed) : ""}</b> · Limits <b className="text-ink">{money(m.minAmount)} – {moneyShort(m.maxAmount)}</b>
                {m.codLimit ? <> · COD up to <b className="text-ink">{money(m.codLimit)}</b></> : null}
              </p>
              <div className="mt-4 flex items-center gap-2 border-t border-line pt-3">
                <Switch
                  checked={m.enabled} label={m.label + " enabled"}
                  onChange={(on) => {
                    if (!on && db.paymentMethods.filter((x) => x.enabled).length <= 1) { notify.warn("Keep at least one payment method enabled."); api.refresh(); return; }
                    m.enabled = on;
                    api.done(`${m.label} ${on ? "enabled" : "disabled"}`, on ? "success" : "info");
                  }}
                />
                <span className="text-[11px] text-muted">{m.enabled ? "Shown at checkout" : "Hidden at checkout"}</span>
                <div className="ml-auto">{actions}</div>
              </div>
            </article>
          );
        }}
        form={{
          title: (m) => "Edit " + (m?.label ?? "method"), sub: (m) => m?.gateway ?? "", icon: "ti-credit-card", size: "lg",
          fields,
          toValues: (m) => ({ ...m }),
          validate: (v) => (v.maxAmount != null && v.minAmount != null && Number(v.maxAmount) < Number(v.minAmount) ? { maxAmount: "Must be at least the minimum amount." } : {}),
          save: (v, m) => {
            if (!m) return false;
            Object.assign(m, v);
            if (!m.enabled && !db.paymentMethods.some((x) => x.enabled)) m.enabled = true;
            return m.label + " updated";
          },
        }}
        empty={{ icon: "ti-credit-card-off", title: "No payment methods", text: "Nothing matches this filter." }}
      />
    </div>
  );
}
