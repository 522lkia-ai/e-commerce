"use no memo";
import { Avatar, Chip, CustCell, DefList, ListPage, OrderLink, Section, Tag } from "@/components/shop";
import Stars from "@/components/ui/Stars";
import { customer, db, type Customer, type Feedback } from "@/core/data/shop";
import { ago, fmtDate, pct } from "@/utils/format";

type Row = Feedback & { cust?: Customer };
const rows = (): Row[] => db.feedback.map((f) => ({ ...f, cust: customer(f.customerId) }));
const KIND: Record<string, [string, string]> = { store: ["Store", "ti-building-store"], delivery: ["Delivery", "ti-truck-delivery"], service: ["Service", "ti-headset"], packaging: ["Packaging", "ti-package"] };
const Kind = ({ k }: { k: string }) => <span className="inline-flex items-center gap-1.5 text-xs font-semibold"><i className={`ti ${KIND[k]?.[1] || "ti-message"} text-sm text-muted`} />{KIND[k]?.[0] || k}</span>;
const raw = (id: string) => db.feedback.find((x) => x.id === id);

/** Customer Reviews (/customer-reviews): moderation (publish / hide), replies, delete and CSV. */
export default function CustomerReviews() {
  return (
    <ListPage<Row>
      group="customers" current="customerReviews" title="Customer Reviews" icon="ti-message-star" groupTo="customers"
      description="What customers say about the store, delivery, service and packaging. Moderate, reply and spot recurring complaints."
      pageKey="reviews" noun="review" searchPlaceholder="Search reviews, customers or tags…" minWidth="58rem"
      rows={rows}
      empty={{ icon: "ti-message-off", title: "No reviews yet", text: "Customer feedback will appear here." }}
      kpis={(all) => {
        const avg = all.length ? all.reduce((s, f) => s + f.rating, 0) / all.length : 0, pub = all.filter((f) => f.status === "published");
        return [
          { label: "Average rating", value: avg, decimals: 2, suffix: " ★", icon: "ti-star", tone: "gold", delta: all.filter((f) => f.rating >= 4).length + " happy", trend: [4.1, 4.2, 4.2, 4.3, 4.3, 4.4, avg], note: "Across all feedback" },
          { label: "Total reviews", value: all.length, icon: "ti-message-star", tone: "sky", delta: pub.length + " published", deltaTone: "chip-sky", trend: [10, 14, 17, 21, 24, 27, all.length], note: "Store, delivery, service, packaging" },
          { label: "Awaiting moderation", value: all.filter((f) => f.status === "pending").length, icon: "ti-clock", tone: "clay", delta: "Needs review", deltaTone: "chip-gold", trend: [2, 3, 2, 4, 3, 4, 4], note: "Publish or hide to clear" },
          { label: "Reply rate", value: pct(pub.filter((f) => f.reply).length, pub.length), suffix: "%", icon: "ti-message-reply", tone: "sage", delta: pub.filter((f) => f.reply).length + " replied", trend: [20, 25, 28, 30, 33, 35, 38], note: "Of published reviews" },
        ];
      }}
      tabs={[["pending", "Pending", (f) => f.status === "pending"], ["published", "Published", (f) => f.status === "published"], ["hidden", "Hidden", (f) => f.status === "hidden"]]}
      filters={[
        { id: "kind", label: "Review type", all: "All types", options: Object.entries(KIND).map(([k, v]) => [k, v[0]] as const), test: (f, v) => f.kind === v },
        { id: "rating", label: "Rating", all: "Any rating", options: [5, 4, 3, 2, 1].map((n) => [String(n), n + " star" + (n > 1 ? "s" : "")] as const), test: (f, v) => f.rating === Number(v) },
      ]}
      sorts={{
        new: ["Newest first", (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()],
        high: ["Highest rating", (a, b) => b.rating - a.rating],
        low: ["Lowest rating", (a, b) => a.rating - b.rating],
      }}
      search={(f) => [f.title, f.body, f.tags.join(" "), f.cust?.name, f.orderId].join(" ")}
      columns={[
        { h: "Customer", render: (f) => <CustCell c={f.cust} sub={f.orderId ? <OrderLink id={f.orderId} /> : ""} /> },
        {
          h: "Review", render: (f) => (
            <div className="max-w-[22rem]">
              <div className="flex items-center gap-2"><Stars rating={f.rating} /><b className="truncate text-xs text-ink">{f.title}</b></div>
              <p className="mt-0.5 line-clamp-2 text-[11.5px] text-muted">{f.body}</p>
              {f.reply && <p className="mt-1 text-[11px] font-semibold text-primary"><i className="ti ti-corner-down-right" /> Replied</p>}
            </div>
          ),
        },
        { h: "Type", render: (f) => <Kind k={f.kind} /> },
        { h: "Date", render: (f) => <span className="whitespace-nowrap text-xs text-muted">{ago(f.date)}</span> },
        { h: "Status", render: (f) => <Chip kind="state" status={f.status} /> },
      ]}
      actions={[
        { id: "publish", icon: "ti-circle-check", label: "Publish", when: (f) => f.status !== "published", run: (f, api) => { const r = raw(f.id); if (r) r.status = "published"; api.done("Review published"); } },
        { id: "hide", icon: "ti-eye-off", label: "Hide", when: (f) => f.status === "published", run: (f, api) => { const r = raw(f.id); if (r) r.status = "hidden"; api.done("Review hidden", "info"); } },
        {
          id: "reply", icon: "ti-message-reply", label: "Reply", run: async (f, api) => {
            const v = await api.form({ title: "Reply to review", sub: f.cust ? f.cust.name : "", icon: "ti-message-reply", size: "sm", fields: [{ id: "text", label: "Your reply", type: "textarea", required: true, rows: 4 }], note: `“${f.body}”` }, { text: f.reply ? f.reply.text : "" });
            const r = raw(f.id);
            if (v && r) { r.reply = { text: String(v.text), at: new Date().toISOString() }; api.done("Reply saved"); }
          },
        },
      ]}
      detail={(f, api) => ({
        thumb: f.cust ? <Avatar c={f.cust} size="2.9rem" /> : undefined, title: f.cust ? f.cust.name : "Guest", sub: `${KIND[f.kind]?.[0] || f.kind} · ${ago(f.date)}`,
        body: (
          <>
            <div className="flex flex-wrap items-center gap-2"><Stars rating={f.rating} /><Chip kind="state" status={f.status} /></div>
            <div><p className="text-sm font-bold text-ink">{f.title}</p><p className="mt-1 text-xs leading-relaxed text-muted">{f.body}</p></div>
            <div className="flex flex-wrap gap-1.5">{f.tags.map((t) => <Tag key={t}>{t}</Tag>)}</div>
            <DefList rows={[["Order", f.orderId ? <OrderLink id={f.orderId} /> : "—"], ["Type", KIND[f.kind]?.[0] || f.kind], ["Date", fmtDate(f.date)]]} />
            {f.reply && <Section title="Your reply"><div className="addr"><b>{ago(f.reply.at)}</b>{f.reply.text}</div></Section>}
          </>
        ),
        foot: (
          <>
            <button type="button" className="btn-soft" onClick={() => void api.run("reply", f)}><i className="ti ti-message-reply" />{f.reply ? "Edit reply" : "Reply"}</button>
            {f.status === "published"
              ? <button type="button" className="btn-soft" onClick={() => void api.run("hide", f)}><i className="ti ti-eye-off" />Hide</button>
              : <button type="button" className="btn-primary !rounded-xl !px-3.5 !py-2" onClick={() => void api.run("publish", f)}><i className="ti ti-circle-check" />Publish</button>}
          </>
        ),
      })}
      del={{ title: () => "Delete this review?", message: () => "It is removed for good. Hide it instead to keep a record.", confirm: "Delete review", run: (f) => { db.feedback = db.feedback.filter((x) => x.id !== f.id); return "Review deleted"; } }}
      csv={{ file: "customer-reviews.csv", head: ["ID", "Customer", "Order", "Type", "Rating", "Title", "Review", "Status", "Date"], row: (f) => [f.id, f.cust ? f.cust.name : "", f.orderId, f.kind, f.rating, f.title, f.body, f.status, f.date.slice(0, 10)] }}
    />
  );
}
