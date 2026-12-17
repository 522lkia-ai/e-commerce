"use no memo";
/* FAQs (`faqs` in `M_modules_pages_support`): help-centre answers grouped by topic, publish / hide, sort order. */
import { Chip, EngineListPage, Pill, type ListConfig } from "@/components/engine";
import { rng } from "@/core/data/mstore";
import { num } from "@/utils/format";
import { isoAgo, kp, trend } from "./shared/helpers";

export interface Faq {
  id: string; question: string; answer: string; category: string; published: boolean; order: number; helpful: number; createdAt: string;
}

const FAQ_CATS = ["Orders", "Shipping", "Payments", "Returns", "Account"];

const faqSeed = (): Faq[] => {
  const Q: Record<string, [string, string][]> = {
    Orders: [["How do I place an order?", "Add items to your cart, review it, and check out as a guest or with your account. You will receive a confirmation email straight away."], ["Can I change or cancel my order?", "Yes, until it ships. Open your order in My Account and choose Cancel, or contact support."], ["How do I track my order?", "Use the tracking link in your shipping email or enter your order number on the Track Order page."], ["Do you offer gift wrapping?", "Gift wrapping is available at checkout for a small fee and includes a personalised card."]],
    Shipping: [["How long does delivery take?", "Metro cities receive orders in 1 to 3 days. Other locations usually take 3 to 6 working days."], ["Do you ship across India?", "We deliver to over 19,000 pincodes. Enter yours on a product page to check availability."], ["Is shipping free?", "Shipping is free on orders above 499. A flat fee applies to smaller orders."], ["Can I change my delivery address?", "You can update it before the order is packed by contacting support with your order number."]],
    Payments: [["Which payment methods are accepted?", "Credit and debit cards, UPI, net banking, popular wallets and cash on delivery in select areas."], ["Is it safe to pay online?", "Payments are processed through PCI-DSS compliant gateways. We never store your full card details."], ["My payment failed but money was deducted", "The amount is automatically reversed within 5 to 7 working days. Contact support if it does not arrive."], ["Do you accept cash on delivery?", "Yes, for orders up to 10,000 where the pincode supports it."]],
    Returns: [["What is your return policy?", "Most items can be returned within 7 days of delivery if they are unused and in original packaging."], ["How do I start a return?", "Go to My Orders, choose the item, and pick Return. A pickup is scheduled within 2 days."], ["When will I get my refund?", "Refunds reach the original payment method within 3 to 5 working days after we receive the item."], ["Which items cannot be returned?", "Perishables, innerwear and personalised products are not eligible for return."]],
    Account: [["How do I reset my password?", "Choose Forgot password on the sign-in page and follow the link we email you."], ["How do I update my details?", "Open My Account, then Profile, edit your details and save."], ["Can I delete my account?", "Yes. Contact support and we will remove your personal data within 30 days."], ["How do loyalty points work?", "You earn 1 point per 100 spent. Points can be redeemed at checkout once you have 200 or more."]],
  };
  const r = rng(1313);
  let n = 0;
  return FAQ_CATS.flatMap((category) => Q[category].map(([question, answer], i) => ({ id: "FQ-" + (101 + n++), question, answer, category, published: r.chance(0.85), order: i + 1, helpful: r.int(12, 340), createdAt: isoAgo(n * 2) })));
};

const status = (r: Faq) => (r.published ? <Pill label="Published" tone="success" /> : <Pill label="Hidden" tone="muted" />);

const cfg: ListConfig<Faq> = {
  group: "support", current: "faqs", key: "faqs", seed: faqSeed, idPrefix: "FQ-", idStart: 101, title: "FAQs", icon: "ti-help-circle", singular: "FAQ",
  desc: "Publish answers to the questions shoppers ask most, grouped by topic.", defaults: { published: true, category: "Orders", order: 1, helpful: 0 }, per: 10,
  kpis: (rows) => [
    kp("Total FAQs", rows.length, "ti-help-circle", "gold", "Across all topics", { trend: trend(71) }),
    kp("Published", rows.filter((r) => r.published).length, "ti-world-check", "sage", "Visible on the help centre", { trend: trend(72) }),
    kp("Unpublished", rows.filter((r) => !r.published).length, "ti-eye-off", "clay", "Hidden drafts", { trend: trend(73) }),
    kp("Helpful votes", rows.reduce((s, r) => s + r.helpful, 0), "ti-thumb-up", "sky", "From shoppers", { trend: trend(74) }),
  ],
  tabs: [["all", "All", () => true], ...FAQ_CATS.map((c) => [c, c, (r: Faq) => r.category === c] as const)],
  search: ["question", "answer"],
  sorts: [["order", "Category order", (a, b) => FAQ_CATS.indexOf(a.category) - FAQ_CATS.indexOf(b.category) || a.order - b.order], ["help", "Most helpful", (a, b) => b.helpful - a.helpful]],
  columns: [
    { label: "Question", cell: (r, c) => c.link(r, <div className="min-w-0 max-w-[26rem]"><p className="truncate text-[13px] font-bold text-ink">{r.question}</p><p className="truncate text-[11px] text-muted">{r.answer}</p></div>) },
    { label: "Category", cell: (r) => <Chip tone="sky">{r.category}</Chip> },
    { label: "Status", cell: status },
    { label: "Helpful", num: true, cell: (r) => <span className="tabular-nums">{num(r.helpful)}</span> },
    { label: "Order", num: true, key: "order" },
  ],
  detailTitle: (r) => r.category,
  detail: (r) => (
    <>
      <div className="flex items-center gap-2">{status(r)}<span className="text-xs text-muted">{num(r.helpful) + " found this helpful"}</span></div>
      <h3 className="text-base font-extrabold leading-snug text-ink">{r.question}</h3>
      <p className="rounded-2xl bg-surface-2 p-4 text-sm leading-relaxed text-ink">{r.answer}</p>
    </>
  ),
  form: {
    title: "Add FAQ", sub: "Keep answers short and specific.", wide: true,
    fields: [
      { name: "question", label: "Question", required: true, max: 140, col: 2 },
      { name: "answer", label: "Answer", type: "textarea", required: true, rows: 5, max: 800, col: 2 },
      { name: "category", label: "Category", type: "select", options: FAQ_CATS },
      { name: "order", label: "Sort order", type: "number", min: 1, max: 99, step: 1, required: true },
      { name: "published", label: "Published", type: "switch", hint: "Show it on the help centre.", col: 2 },
    ],
  },
  actions: [{ id: "pub", icon: "ti-eye", label: "Publish or hide", run: (r, a) => { r.published = !r.published; a.toast(r.published ? "FAQ published" : "FAQ hidden", "info"); } }],
  bulk: [{ id: "pub", label: "Publish", icon: "ti-eye", set: { published: true } }, { id: "hide", label: "Hide", icon: "ti-eye-off", set: { published: false } }],
  export: [["ID", (r) => r.id], ["Question", (r) => r.question], ["Answer", (r) => r.answer], ["Category", (r) => r.category], ["Published", (r) => (r.published ? "Yes" : "No")], ["Order", (r) => r.order]],
};

export default function Faqs() {
  return <EngineListPage cfg={cfg} />;
}
