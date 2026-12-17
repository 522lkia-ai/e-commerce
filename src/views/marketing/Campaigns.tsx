"use no memo";
import { Chip, DefList, ListPage, Metric, Section, fromInputDate, toInputDate, type FieldOption, type FormField } from "@/components/shop";
import { db, type Campaign } from "@/core/data/shop";
import { fmtDate, money, moneyShort, num, pct } from "@/utils/format";
import { CHANNEL, DAYMS, N, S, by, newId, trail } from "./shared/helpers";
import { DateRange, TrackBar } from "./shared/parts";

const ctr = (c: Campaign) => (c.reach ? (c.clicks / c.reach) * 100 : 0);
const roi = (c: Campaign) => (c.spent ? ((c.revenue - c.spent) / c.spent) * 100 : 0);
const CHANNEL_OPTS = Object.entries(CHANNEL).map(([k, v]) => [k, v[1]] as const);
const audiences = (): FieldOption[] => ["All customers", ...db.groups.map((g) => g.name), "Abandoned carts", "No order in 90 days"];

function ChanTag({ ch }: { ch: string }) {
  const [icon, label] = CHANNEL[ch] || ["ti-speakerphone", ch];
  return <span className="inline-flex items-center gap-1.5 text-xs font-semibold"><i className={`ti ${icon} text-sm text-muted`} />{label}</span>;
}
function Funnel({ l, n, p }: { l: string; n: number; p: number }) {
  return <div><div className="mb-1 flex justify-between text-xs"><span className="text-muted">{l}</span><b className="tabular-nums text-ink">{num(n)}</b></div><TrackBar p={p} /></div>;
}

const fields = (): FormField[] => [
  { id: "name", label: "Campaign name", span: 2, required: true, maxlength: 60, placeholder: "e.g. Festive launch teaser" },
  { id: "channel", label: "Channel", type: "select", options: CHANNEL_OPTS },
  { id: "objective", label: "Objective", type: "select", options: ["Awareness", "Sales", "Acquisition", "Retention", "Win back", "Recover carts", "Installs"] },
  { id: "audience", label: "Audience", type: "select", options: audiences },
  { id: "budget", label: "Budget", type: "number", min: 0, prefix: "₹", required: true },
  { id: "startsAt", label: "Starts", type: "date", required: true },
  { id: "endsAt", label: "Ends", type: "date", required: true },
  { id: "status", label: "Status", type: "select", options: [["draft", "Draft"], ["scheduled", "Scheduled"], ["live", "Live"], ["paused", "Paused"], ["ended", "Ended"]] },
];

/** Campaigns (/campaigns): multi-channel campaign table with ROI, funnel drawer, pause/launch/end. */
export default function Campaigns() {
  return (
    <ListPage<Campaign>
      group="marketing" current="campaigns" title="Marketing Campaigns" crumb="Campaigns" groupTo="coupons" icon="ti-speakerphone"
      description="Plan and track campaigns across email, SMS, push, social and paid ads. Compare spend, reach and return side by side."
      pageKey="campaigns" noun="campaign" addLabel="New campaign" rows={() => db.campaigns} searchPlaceholder="Search campaigns…" minWidth="64rem"
      empty={{ icon: "ti-speakerphone", title: "No campaigns found", text: "Plan a campaign to reach customers across channels." }}
      kpis={(all) => {
        const spent = all.reduce((s, c) => s + c.spent, 0), rev = all.reduce((s, c) => s + c.revenue, 0);
        return [
          { label: "Total spend", text: moneyShort(spent), icon: "ti-wallet", tone: "clay", trend: trail(60), note: `${all.filter((c) => c.status === "live").length} campaigns live` },
          { label: "Revenue", text: moneyShort(rev), icon: "ti-coins", tone: "sage", delta: "Attributed", deltaTone: "chip-up", trend: trail(300), note: "Last-click attribution" },
          { label: "Return on spend", value: spent ? rev / spent : 0, decimals: 1, suffix: "x", icon: "ti-trending-up", tone: "gold", note: "Revenue per ₹1 spent" },
          { label: "Conversions", value: all.reduce((s, c) => s + c.conversions, 0), icon: "ti-target-arrow", tone: "plum", trend: trail(200), note: "Orders from campaigns" },
        ];
      }}
      tabs={[["live", "Live", (r) => r.status === "live"], ["scheduled", "Scheduled", (r) => r.status === "scheduled"], ["draft", "Draft", (r) => r.status === "draft"], ["paused", "Paused", (r) => r.status === "paused"], ["ended", "Ended", (r) => r.status === "ended"]]}
      filters={[{ id: "channel", label: "Channel", all: "All channels", options: CHANNEL_OPTS, test: (r, v) => r.channel === v }]}
      sorts={{ new: ["Newest first", by((r) => r.startsAt)], rev: ["Highest revenue", by((r) => r.revenue)], roi: ["Best ROI", by(roi)], spend: ["Highest spend", by((r) => r.spent)] }}
      search={(r) => `${r.name} ${r.objective} ${r.audience}`}
      columns={[
        { h: "Campaign", render: (c, api) => <><button type="button" className="block max-w-[14rem] truncate text-left text-[13px] font-bold text-ink hover:text-primary" onClick={() => api.openDrawer(c.id)}>{c.name}</button><p className="text-[11px] text-muted">{c.objective} · {c.audience}</p></> },
        { h: "Channel", render: (c) => <ChanTag ch={c.channel} /> },
        { h: "Budget", render: (c) => <div className="w-28"><div className="flex justify-between text-[11px]"><b className="tabular-nums text-ink">{moneyShort(c.spent)}</b><span className="text-muted">of {moneyShort(c.budget)}</span></div><TrackBar p={pct(c.spent, c.budget)} /></div> },
        { h: "Reach", cls: "num", render: (c) => (c.reach ? num(c.reach) : "—") },
        { h: "CTR", cls: "num", render: (c) => (c.reach ? ctr(c).toFixed(1) + "%" : "—") },
        { h: "Conv.", cls: "num", render: (c) => num(c.conversions) },
        { h: "ROI", cls: "num", render: (c) => (c.spent ? <b className={roi(c) >= 0 ? "text-emerald-700" : "text-danger"}>{roi(c) >= 0 ? "+" : ""}{Math.round(roi(c))}%</b> : "—") },
        { h: "Dates", render: (c) => <DateRange a={c.startsAt} b={c.endsAt} /> },
        { h: "Status", render: (c) => <Chip kind="state" status={c.status} /> },
      ]}
      detail={(c, api) => {
        const [icon, label, tone] = CHANNEL[c.channel] || ["ti-speakerphone", "", "gold"];
        return {
          thumb: <span className={`oc-ico tone-${tone}`}><i className={`ti ${icon}`} /></span>, title: c.name, sub: `${label} · ${c.objective}`,
          body: (
            <>
              <div className="flex items-center gap-2"><Chip kind="state" status={c.status} /><span className="text-xs text-muted">{fmtDate(c.startsAt)} – {fmtDate(c.endsAt)}</span></div>
              <dl className="grid grid-cols-3 gap-2"><Metric label="Spend" value={moneyShort(c.spent)} tone="clay" /><Metric label="Revenue" value={moneyShort(c.revenue)} tone="sage" /><Metric label="ROI" value={c.spent ? Math.round(roi(c)) + "%" : "—"} tone="gold" /></dl>
              <Section title="Funnel">
                <div className="space-y-3">
                  <Funnel l="Reach" n={c.reach} p={100} />
                  <Funnel l={`Clicks · ${ctr(c).toFixed(1)}% of reach`} n={c.clicks} p={c.reach ? Math.max(2, pct(c.clicks, c.reach) * 4) : 0} />
                  <Funnel l={`Conversions · ${c.clicks ? ((c.conversions / c.clicks) * 100).toFixed(1) : "0"}% of clicks`} n={c.conversions} p={c.clicks ? Math.max(2, pct(c.conversions, c.clicks)) : 0} />
                </div>
              </Section>
              <Section title="Details"><DefList rows={[["Audience", c.audience], ["Budget", money(c.budget)], ["Spent", `${money(c.spent)} (${pct(c.spent, c.budget)}%)`], ["Cost per conversion", c.conversions ? money(c.spent / c.conversions) : "—"]]} /></Section>
            </>
          ),
          foot: (
            <>
              <span className="text-[11px] text-muted">Created {fmtDate(c.createdAt)}</span>
              <div className="flex gap-2">
                {c.status === "live" && <button type="button" className="btn-soft" onClick={() => void api.run("pause", c)}><i className="ti ti-player-pause" />Pause</button>}
                {(c.status === "paused" || c.status === "draft") && <button type="button" className="btn-soft" onClick={() => void api.run("resume", c)}><i className="ti ti-player-play" />Launch</button>}
                <button type="button" className="btn-soft" onClick={() => void api.run("edit", c)}><i className="ti ti-pencil" />Edit</button>
              </div>
            </>
          ),
        };
      }}
      actions={[
        { id: "pause", icon: "ti-player-pause", label: "Pause", when: (c) => c.status === "live", run: (c, api) => { c.status = "paused"; api.done(`“${c.name}” paused`, "info"); } },
        { id: "resume", icon: "ti-player-play", label: "Launch", when: (c) => c.status === "paused" || c.status === "draft", run: (c, api) => { c.status = +new Date(c.startsAt) > Date.now() ? "scheduled" : "live"; api.done(`“${c.name}” is ${c.status}`); } },
        {
          id: "end", icon: "ti-player-stop", label: "End campaign", when: (c) => c.status === "live" || c.status === "paused",
          run: async (c, api) => {
            if (await api.confirm({ title: `End “${c.name}”?`, message: "It stops running and moves to Ended.", confirm: "End campaign", tone: "warning", icon: "ti-player-stop" })) { c.status = "ended"; api.done("Campaign ended", "info"); }
          },
        },
      ]}
      form={{
        title: (c) => (c ? "Edit campaign" : "New campaign"), sub: () => "Plan the channel, audience and budget.", icon: "ti-speakerphone", size: "lg", add: "Create campaign",
        defaults: () => ({ channel: "email", objective: "Sales", audience: "All customers", status: "draft", startsAt: toInputDate(new Date().toISOString()), endsAt: toInputDate(new Date(Date.now() + 14 * DAYMS).toISOString()), budget: 10000 }),
        toValues: (c) => ({ name: c.name, channel: c.channel, objective: c.objective, audience: c.audience, budget: c.budget, startsAt: toInputDate(c.startsAt), endsAt: toInputDate(c.endsAt), status: c.status }),
        fields,
        validate: (v) => (v.startsAt && v.endsAt && S(v.endsAt) < S(v.startsAt) ? { endsAt: "The end date must be after the start date." } : {}),
        save: (v, c) => {
          const data = {
            name: S(v.name), channel: S(v.channel) as Campaign["channel"], objective: S(v.objective), audience: S(v.audience), budget: N(v.budget),
            startsAt: fromInputDate(S(v.startsAt)), endsAt: fromInputDate(S(v.endsAt), true), status: S(v.status) as Campaign["status"],
          };
          if (c) { Object.assign(c, data); return `“${data.name}” updated`; }
          db.campaigns.unshift({ id: newId("cm"), spent: 0, reach: 0, clicks: 0, conversions: 0, revenue: 0, createdAt: new Date().toISOString(), ...data });
          return `“${data.name}” created`;
        },
      }}
      del={{ title: (c) => `Delete “${c.name}”?`, message: () => "Its results are removed with it.", confirm: "Delete campaign", run: (c) => { db.campaigns = db.campaigns.filter((x) => x.id !== c.id); return "Campaign deleted"; } }}
      csv={{ file: "campaigns.csv", head: ["Name", "Channel", "Objective", "Audience", "Budget", "Spent", "Reach", "Clicks", "Conversions", "Revenue", "ROI %", "Status"], row: (c) => [c.name, c.channel, c.objective, c.audience, c.budget, c.spent, c.reach, c.clicks, c.conversions, c.revenue, Math.round(roi(c)), c.status] }}
    />
  );
}
