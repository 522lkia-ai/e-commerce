"use no memo";
import { useRef } from "react";
import { Chip, ListPage, Metric, type FormField, type FormValues, type ListApi } from "@/components/shop";
import { db, type EmailCampaign } from "@/core/data/shop";
import { useShop } from "@/hooks/useShop";
import { fmtDate, fmtDateTime, moneyShort, num, pct } from "@/utils/format";
import { DAYMS, S, by, dupName, fromLocal, newId, toLocal, trail } from "./shared/helpers";

const TPL: Record<string, [name: string, subject: string, icon: string]> = {
  newsletter: ["Monthly newsletter", "What is new this month", "ti-news"],
  promo: ["Promotional offer", "A special offer just for you", "ti-discount-2"],
  "abandoned-cart": ["Abandoned cart reminder", "You left something behind", "ti-shopping-cart"],
  welcome: ["Welcome email", "Welcome to Dreams POS. Here is 10% off", "ti-hand-stop"],
  winback: ["Win-back offer", "We miss you. Come back for a treat", "ti-heart-handshake"],
};
const TPL_OPTS = Object.entries(TPL).map(([k, v]) => [k, v[0]] as const);
const TEMPLATE_CARDS: [key: string, tone: string, title: string, text: string][] = [
  ["newsletter", "sky", "Newsletter", "Monthly roundup of new arrivals and news."],
  ["promo", "gold", "Promotion", "Announce a sale, coupon or flash deal."],
  ["abandoned-cart", "clay", "Abandoned cart", "Nudge shoppers who left items behind."],
  ["welcome", "sage", "Welcome", "Greet new customers with a first-order offer."],
];
const openRate = (e: EmailCampaign) => (e.delivered ? (e.opens / e.delivered) * 100 : 0);
const clickRate = (e: EmailCampaign) => (e.delivered ? (e.clicks / e.delivered) * 100 : 0);
const sentOnly = (all: EmailCampaign[]) => all.filter((e) => e.status === "sent");
const subscribers = () => db.customers.filter((c) => c.marketing.email && c.status === "active");
function segmentSize(name: string): number {
  if (name === "All subscribers") return subscribers().length;
  const g = db.groups.find((x) => x.name === name);
  return g ? subscribers().filter((c) => c.groups.includes(g.id)).length : subscribers().length;
}

const fields = (): FormField[] => [
  { id: "name", label: "Campaign name", required: true, maxlength: 60 },
  { id: "template", label: "Template", type: "select", options: TPL_OPTS },
  { id: "subject", label: "Subject line", span: 2, required: true, maxlength: 90, hint: "Keep it under 50 characters for mobile inboxes." },
  { id: "segment", label: "Send to", type: "select", options: () => ["All subscribers", ...db.groups.map((g) => g.name)] },
  { id: "status", label: "Status", type: "select", options: [["draft", "Draft"], ["scheduled", "Scheduled"]] },
  { id: "sendAt", label: "Send at", type: "datetime-local", show: (v) => v.status === "scheduled" },
];
const validate = (v: FormValues) => (v.status === "scheduled" && (!v.sendAt || new Date(S(v.sendAt)) <= new Date()) ? { sendAt: "Pick a time in the future." } : {});
function saveEmail(v: FormValues, e: EmailCampaign | null): string {
  const status = S(v.status) as EmailCampaign["status"];
  const data = { name: S(v.name), subject: S(v.subject), template: S(v.template), segment: S(v.segment), status, sendAt: status === "scheduled" ? fromLocal(S(v.sendAt)) : e ? e.sendAt : fromLocal(S(v.sendAt)) };
  if (e) { Object.assign(e, data); return `“${data.name}” updated`; }
  db.emailCampaigns.unshift({ id: newId("em"), sent: 0, delivered: 0, opens: 0, clicks: 0, unsubs: 0, revenue: 0, createdAt: new Date().toISOString(), ...data });
  return `“${data.name}” saved as ${data.status}`;
}

const newSubscribers = (now = Date.now()) => subscribers().filter((c) => now - +new Date(c.joinedAt) < 30 * DAYMS).length;

function Audience() {
  useShop();
  const subs = subscribers().length, sms = db.customers.filter((c) => c.marketing.sms).length, out = db.customers.filter((c) => !c.marketing.email).length;
  const fresh = newSubscribers();
  return (
    <div id="audience" className="oc rise p-5">
      <div className="oc-head"><div><h2 className="oc-title">Audience</h2><p className="text-[11px] text-muted">Customers who agreed to hear from you</p></div></div>
      <dl className="mt-4 grid grid-cols-2 gap-2">
        <Metric label="Email subscribers" value={num(subs)} tone="sky" icon="ti-mail" />
        <Metric label="SMS opt-ins" value={num(sms)} tone="sage" icon="ti-message" />
        <Metric label="Unsubscribed" value={num(out)} tone="clay" icon="ti-mail-off" />
        <Metric label="New (30 days)" value={"+" + num(fresh)} tone="gold" icon="ti-user-plus" />
      </dl>
      <div className="mt-4">
        <div className="mini-bar"><span style={{ width: `${pct(subs, subs + out)}%`, background: "#4f86b5" }} /></div>
        <p className="mt-1.5 text-[11px] text-muted">{pct(subs, subs + out)}% of customers are subscribed</p>
      </div>
    </div>
  );
}

/** Email Marketing (/email-marketing): audience summary, template starters, campaign list with send now / schedule / duplicate. */
export default function EmailMarketing() {
  // a template card opens the add form with that template's name/subject: defaults() reads it synchronously
  const preset = useRef("");
  const defaults = (): FormValues => {
    const tpl = preset.current, t = TPL[tpl];
    return { name: t ? t[0] : "", subject: t ? t[1] : "", template: t ? tpl : "newsletter", segment: "All subscribers", status: "draft", sendAt: toLocal(new Date(Date.now() + 7 * DAYMS).toISOString()) };
  };
  const openTemplate = (api: ListApi<EmailCampaign>, key: string) => {
    preset.current = key;
    api.edit();
    preset.current = "";
  };

  return (
    <div className="space-y-5">
      <ListPage<EmailCampaign>
        group="marketing" current="emailMarketing" title="Email Marketing" groupTo="coupons" icon="ti-mail"
        description="Newsletters, promotions and automated emails. Start from a template, pick an audience and measure opens, clicks and revenue."
        pageKey="email" noun="email campaign" nouns="email campaigns" rows={() => db.emailCampaigns} searchPlaceholder="Search name, subject or segment…" minWidth="62rem" addLabel="New email"
        empty={{ icon: "ti-mail-off", title: "No email campaigns found", text: "Start from a template above to write your first email." }}
        top={(api) => (
          <section className="grid gap-4 lg:grid-cols-3" aria-label="Audience and templates">
            <Audience />
            <div className="oc rise p-5 lg:col-span-2">
              <div className="oc-head"><div><h2 className="oc-title">Start from a template</h2><p className="text-[11px] text-muted">Opens a new email with the subject filled in</p></div></div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {TEMPLATE_CARDS.map(([key, tone, title, text]) => (
                  <button key={key} type="button" data-template={key} className={`li-row tone-${tone} !flex-col !items-start !gap-2 !p-4`} onClick={() => openTemplate(api, key)}>
                    <span className={`oc-ico tone-${tone}`}><i className={`ti ${TPL[key][2]}`} /></span>
                    <b className="text-xs text-ink">{title}</b>
                    <span className="text-[11px] text-muted">{text}</span>
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}
        kpis={(all) => {
          const s = sentOnly(all), del = s.reduce((x, e) => x + e.delivered, 0), recent = s.filter((e) => Date.now() - +new Date(e.sendAt) < 30 * DAYMS);
          return [
            { label: "Avg. open rate", value: del ? (s.reduce((x, e) => x + e.opens, 0) / del) * 100 : 0, decimals: 1, suffix: "%", icon: "ti-mail-opened", tone: "sky", delta: "Industry ~21%", deltaTone: "chip-sky", trend: [34, 37, 36, 40, 42, 41, 43], note: "Across sent campaigns" },
            { label: "Avg. click rate", value: del ? (s.reduce((x, e) => x + e.clicks, 0) / del) * 100 : 0, decimals: 1, suffix: "%", icon: "ti-click", tone: "sage", trend: [6, 7, 8, 9, 8, 10, 11], note: "Clicks per delivered email" },
            { label: "Emails sent · 30 days", value: recent.reduce((x, e) => x + e.sent, 0), icon: "ti-send", tone: "gold", trend: trail(3000), note: `${recent.length} campaigns` },
            { label: "Revenue attributed", text: moneyShort(s.reduce((x, e) => x + e.revenue, 0)), icon: "ti-coins", tone: "plum", trend: trail(120), note: "Orders after a click" },
          ];
        }}
        tabs={[["draft", "Draft", (r) => r.status === "draft"], ["scheduled", "Scheduled", (r) => r.status === "scheduled"], ["sent", "Sent", (r) => r.status === "sent"]]}
        filters={[{ id: "template", label: "Template", all: "All templates", options: TPL_OPTS, test: (r, v) => r.template === v }]}
        sorts={{ date: ["Send date", by((r) => r.sendAt)], open: ["Best open rate", by(openRate)], click: ["Best click rate", by(clickRate)], rev: ["Most revenue", by((r) => r.revenue)] }}
        search={(r) => `${r.name} ${r.subject} ${r.segment}`}
        columns={[
          { h: "Campaign", render: (e) => <><p className="max-w-[16rem] truncate text-[13px] font-bold text-ink">{e.name}</p><p className="max-w-[16rem] truncate text-[11px] text-muted">{e.subject}</p></> },
          { h: "Segment", render: (e) => <span className="text-xs">{e.segment}</span> },
          { h: "Status", render: (e) => <Chip kind="state" status={e.status} /> },
          { h: "Send date", render: (e) => <><p className="whitespace-nowrap text-xs font-semibold text-ink">{fmtDate(e.sendAt)}</p><p className="text-[11px] text-muted">{e.status === "sent" ? "Sent" : e.status === "scheduled" ? "Scheduled" : "Planned"}</p></> },
          { h: "Sent", cls: "num", render: (e) => (e.sent ? num(e.sent) : "—") },
          { h: "Opens", cls: "num", render: (e) => (e.sent ? <b>{openRate(e).toFixed(1)}%</b> : "—") },
          { h: "Clicks", cls: "num", render: (e) => (e.sent ? clickRate(e).toFixed(1) + "%" : "—") },
          { h: "Unsubs", cls: "num", render: (e) => (e.sent ? num(e.unsubs) : "—") },
          { h: "Revenue", cls: "num", render: (e) => (e.revenue ? moneyShort(e.revenue) : "—") },
        ]}
        actions={[
          {
            id: "send", icon: "ti-send", label: "Send now", primary: true, when: (e) => e.status !== "sent",
            run: async (e, api) => {
              const n = segmentSize(e.segment);
              if (!(await api.confirm({ title: `Send “${e.name}” now?`, message: `It goes to ${num(n)} ${e.segment === "All subscribers" ? "subscribers" : "customers in " + e.segment}.`, confirm: "Send now", tone: "warning", icon: "ti-send" }))) return;
              const sent = Math.max(120, n * (40 + Math.floor(Math.random() * 20))), delivered = Math.round(sent * 0.985), o = 0.28 + Math.random() * 0.3, c = 0.04 + Math.random() * 0.1;
              Object.assign(e, { status: "sent", sendAt: new Date().toISOString(), sent, delivered, opens: Math.round(delivered * o), clicks: Math.round(delivered * c), unsubs: Math.floor(Math.random() * 6), revenue: Math.round((delivered * c * 160) / 100) * 100 });
              api.done(`“${e.name}” sent to ${num(sent)} recipients`);
            },
          },
          {
            id: "schedule", icon: "ti-calendar-time", label: "Schedule", when: (e) => e.status === "draft",
            run: async (e, api) => {
              const v = await api.form({
                title: "Schedule email", sub: e.name, icon: "ti-calendar-time", size: "sm", submit: "Schedule",
                fields: [{ id: "at", label: "Send at", type: "datetime-local", required: true, validate: (x) => (new Date(S(x)) <= new Date() ? "Pick a time in the future." : "") }],
              }, { at: toLocal(new Date(Date.now() + DAYMS).toISOString()) });
              if (!v) return;
              e.sendAt = fromLocal(S(v.at)); e.status = "scheduled";
              api.done(`Scheduled for ${fmtDateTime(e.sendAt)}`, "info");
            },
          },
          {
            id: "dup", icon: "ti-copy", label: "Duplicate",
            run: (e, api) => {
              db.emailCampaigns.unshift({ ...e, id: newId("em"), name: dupName(e.name), status: "draft", sent: 0, delivered: 0, opens: 0, clicks: 0, unsubs: 0, revenue: 0, sendAt: new Date(Date.now() + 7 * DAYMS).toISOString(), createdAt: new Date().toISOString() });
              api.done("Duplicated as a draft");
            },
          },
        ]}
        form={{
          title: (e) => (e ? "Edit email" : "New email campaign"), sub: () => "Write the subject and choose who receives it.", icon: "ti-mail", size: "lg",
          add: "Save draft", canEdit: (e) => e.status !== "sent", fields, validate, defaults,
          toValues: (e) => ({ name: e.name, subject: e.subject, template: e.template, segment: e.segment, status: e.status, sendAt: toLocal(e.sendAt) }),
          save: saveEmail,
        }}
        del={{ title: (e) => `Delete “${e.name}”?`, confirm: "Delete email", run: (e) => { db.emailCampaigns = db.emailCampaigns.filter((x) => x.id !== e.id); return "Email campaign deleted"; } }}
        csv={{ file: "email-campaigns.csv", head: ["Name", "Subject", "Segment", "Status", "Send date", "Sent", "Open rate %", "Click rate %", "Unsubscribes", "Revenue"], row: (e) => [e.name, e.subject, e.segment, e.status, e.sendAt.slice(0, 10), e.sent, openRate(e).toFixed(1), clickRate(e).toFixed(1), e.unsubs, e.revenue] }}
      />
    </div>
  );
}
