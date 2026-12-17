"use no memo";
import { Chip, EngineListPage, IconTile, Person, Pill, Sub, type ListConfig } from "@/components/engine";
import { NAMES, rng, slugify } from "@/core/data/mstore";
import { ago, fmtDate, fmtDateTime } from "@/utils/format";
import { isoAgo, kp, trend } from "./shared/helpers";

export interface CmsPage { id: string; title: string; slug: string; status: string; body: string; updatedAt: string; author: string; createdAt: string }

const PARAS: Record<string, string> = {
  "About us": "Dreams POS Retail began as a single neighbourhood store and now serves customers across India.\n\nWe believe in honest pricing, quick delivery and people who pick up the phone.",
  "Privacy policy": "We collect only the information needed to fulfil your orders and improve the store.\n\nWe never sell personal data. You can request deletion at any time by contacting support.",
};
const cmsSeed = (): CmsPage[] => {
  const T = ["About us", "Contact us", "Privacy policy", "Terms of service", "Shipping policy", "Returns and refunds", "Size guide", "Gift card terms", "Careers", "Store locator", "Warranty information", "Bulk orders", "Press and media", "Sustainability", "Cookie policy", "Accessibility statement"];
  const r = rng(52);
  return T.map((title, i) => ({
    id: "PG-" + (101 + i), title, slug: slugify(title), status: r.chance(0.78) ? "published" : "draft",
    body: PARAS[title] || `${title} content for Dreams POS Retail.\n\nThis page is maintained by the store team. Update it from the CMS whenever policies or details change.`,
    updatedAt: isoAgo(r.int(0, 60), r.int(0, 20)), author: r.pick(NAMES), createdAt: isoAgo(90 - i),
  }));
};
const touch = (r: CmsPage) => { r.updatedAt = new Date().toISOString(); };

const cfg: ListConfig<CmsPage> = {
  group: "store", current: "cmsPages", key: "cms-pages", seed: cmsSeed, idPrefix: "PG-", idStart: 101, title: "CMS Pages", icon: "ti-file-text", singular: "page",
  desc: "Create and publish static content pages such as policies, about and help.", defaults: { status: "draft", body: "" },
  kpis: (rows) => [
    kp("Total pages", rows.length, "ti-file-text", "gold", "Content pages", { trend: trend(21) }),
    kp("Published", rows.filter((r) => r.status === "published").length, "ti-world-check", "sage", "Live on the storefront", { trend: trend(22) }),
    kp("Drafts", rows.filter((r) => r.status === "draft").length, "ti-pencil", "clay", "Waiting to publish", { trend: trend(23) }),
    kp("Edited this week", rows.filter((r) => Date.now() - new Date(r.updatedAt).getTime() < 7 * 864e5).length, "ti-history", "sky", "Recent updates", { trend: trend(24) }),
  ],
  tabs: [["all", "All", () => true], ["published", "Published", (r) => r.status === "published"], ["draft", "Draft", (r) => r.status === "draft"]],
  search: ["title", "slug", "author"],
  sorts: [["edit", "Recently edited", (a, b) => b.updatedAt.localeCompare(a.updatedAt)], ["title", "Title A-Z", (a, b) => a.title.localeCompare(b.title)]],
  columns: [
    {
      label: "Page",
      cell: (r, c) => c.link(r, (
        <div className="flex items-center gap-3">
          <IconTile icon="ti-file-text" tone={r.status === "published" ? "sage" : "gold"} size="2.25rem" />
          <div className="min-w-0"><p className="truncate text-[13px] font-bold text-ink">{r.title}</p><p className="truncate text-[11px] text-muted">/{r.slug}</p></div>
        </div>
      )),
    },
    { label: "Status", cell: (r) => <Pill label={r.status} /> },
    { label: "Author", cell: (r) => <Person name={r.author} /> },
    { label: "Last edited", cell: (r) => <><p className="text-xs text-ink">{fmtDate(r.updatedAt)}</p><Sub>{ago(r.updatedAt)}</Sub></> },
  ],
  detailTitle: (r) => r.title,
  detail: (r) => (
    <>
      <div className="flex flex-wrap items-center gap-2"><Pill label={r.status} /><Chip>{"/" + r.slug}</Chip></div>
      <article className="rounded-2xl border border-line bg-surface-2/50 p-5">
        <h3 className="text-lg font-extrabold text-ink">{r.title}</h3>
        <div className="mt-3 space-y-3 text-sm leading-relaxed text-ink/90">
          {(r.body || "").trim()
            ? r.body.split(/\n{2,}/).map((p, i) => <p key={i}>{p.split("\n").map((line, k) => <span key={k}>{k > 0 && <br />}{line}</span>)}</p>)
            : <p className="text-muted">This page has no content yet.</p>}
        </div>
      </article>
      <p className="text-[11px] text-muted">Last edited {fmtDateTime(r.updatedAt)} by {r.author || "Admin"}</p>
    </>
  ),
  form: {
    title: "Add page", sub: "Pages are available at /slug once published.", wide: true,
    fields: [
      { name: "title", label: "Title", required: true, max: 80, col: 2 },
      { name: "slug", label: "Slug", hint: "Leave blank to generate from the title.", validate: (v) => (!v || /^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(v)) ? "" : "Use lowercase letters, numbers and hyphens only.") },
      { name: "status", label: "Status", type: "select", options: [["draft", "Draft"], ["published", "Published"]] },
      { name: "body", label: "Content", type: "textarea", rows: 8, max: 4000, col: 2, hint: "Separate paragraphs with a blank line." },
    ],
  },
  onSave: (r, _isNew, api) => {
    const s = r.slug || slugify(r.title) || "page";
    let n = s, k = 2;
    while (api.rows.some((x) => x !== r && x.slug === n)) n = s + "-" + k++;
    r.slug = n; touch(r); r.author = r.author || "You";
  },
  actions: [
    { id: "pub", icon: "ti-world-upload", label: "Publish", show: (r) => r.status === "draft", run: (r, a) => { r.status = "published"; touch(r); a.toast("Page published"); } },
    { id: "unpub", icon: "ti-world-off", label: "Unpublish", show: (r) => r.status === "published", run: (r, a) => { r.status = "draft"; touch(r); a.toast("Moved back to draft", "info"); } },
  ],
  bulk: [{ id: "pub", label: "Publish", icon: "ti-world-upload", set: { status: "published" } }, { id: "draft", label: "Unpublish", icon: "ti-world-off", set: { status: "draft" } }],
  export: [["ID", (r) => r.id], ["Title", (r) => r.title], ["Slug", (r) => r.slug], ["Status", (r) => r.status], ["Updated", (r) => r.updatedAt]],
};

export default function CmsPages() {
  return <EngineListPage cfg={cfg} />;
}
