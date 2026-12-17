"use no memo";
import { Chip, EngineListPage, Person, Pill, type ListConfig } from "@/components/engine";
import { NAMES, rng } from "@/core/data/mstore";
import { fmtDate, num } from "@/utils/format";
import { day, isoAgo, kp, trend } from "./shared/helpers";

export interface BlogPost { id: string; title: string; category: string; author: string; status: string; date: string; tags: string; views: number; excerpt: string; createdAt: string }

const BLOG_CATS = ["Guides", "News", "Trends", "Behind the scenes", "Offers"];
const blogSeed = (): BlogPost[] => {
  const T = ["10 ways to style your home this season", "Meet the makers behind our organic range", "How we pack your orders with care", "The complete gift guide for every budget", "What is new in store this month", "Five kitchen gadgets worth the counter space", "Sustainable packaging: our 2026 goals", "How to choose the right running shoes", "Festive shopping checklist", "Behind the scenes at our Pune warehouse", "Winter wardrobe essentials", "Understanding our returns policy", "Customer stories: the Rao family kitchen", "Smart ways to save with coupons", "Top 8 tech accessories under 1999", "A day in the life of a delivery partner", "Care guide for cotton and linen", "Why we love local brands"];
  const r = rng(404);
  return T.map((title, i) => {
    const off = r.int(-70, 25), status = off > 0 ? "scheduled" : r.chance(0.15) ? "draft" : "published";
    return {
      id: "BL-" + (101 + i), title, category: r.pick(BLOG_CATS), author: r.pick(NAMES.slice(0, 8)), status, date: day(off),
      tags: r.pick(["home, style", "organic, food", "gifts, festive", "tech, deals", "fashion, care", "delivery, team"]),
      views: status === "published" ? r.int(300, 14000) : 0, excerpt: "A short summary of this story for the blog index and social sharing cards.", createdAt: isoAgo(80 - i),
    };
  });
};

const cfg: ListConfig<BlogPost> = {
  group: "store", current: "blogManagement", key: "blog-posts", seed: blogSeed, idPrefix: "BL-", idStart: 101, title: "Blog Management", icon: "ti-news", singular: "post",
  desc: "Write, schedule and track the stories that bring shoppers to your store.", defaults: { status: "draft", category: "Guides", views: 0, excerpt: "" },
  kpis: (rows) => {
    const pub = rows.filter((r) => r.status === "published"), views = rows.reduce((s, r) => s + r.views, 0);
    return [
      kp("Total posts", rows.length, "ti-news", "gold", "All stories", { trend: trend(31) }),
      kp("Published", pub.length, "ti-circle-check", "sage", rows.filter((r) => r.status === "scheduled").length + " scheduled", { trend: trend(32) }),
      kp("Total views", views, "ti-eye", "sky", "Lifetime reads", { trend: trend(33) }),
      kp("Avg views per post", pub.length ? Math.round(views / pub.length) : 0, "ti-chart-bar", "clay", "Published posts only", { trend: trend(34) }),
    ];
  },
  tabs: [["all", "All", () => true], ["published", "Published", (r) => r.status === "published"], ["scheduled", "Scheduled", (r) => r.status === "scheduled"], ["draft", "Draft", (r) => r.status === "draft"]],
  filters: [{ key: "category", label: "All categories", options: BLOG_CATS }],
  search: (r) => [r.title, r.author, r.tags, r.category].join(" "),
  sorts: [["new", "Newest", (a, b) => b.date.localeCompare(a.date)], ["views", "Most viewed", (a, b) => b.views - a.views], ["title", "Title A-Z", (a, b) => a.title.localeCompare(b.title)]],
  columns: [
    { label: "Post", cell: (r, c) => c.link(r, <div className="min-w-0 max-w-[22rem]"><p className="truncate text-[13px] font-bold text-ink">{r.title}</p><p className="truncate text-[11px] text-muted">{r.tags}</p></div>) },
    { label: "Category", cell: (r) => <Chip tone="sky">{r.category}</Chip> },
    { label: "Author", cell: (r) => <Person name={r.author} /> },
    { label: "Status", cell: (r) => <Pill label={r.status} /> },
    { label: "Publish date", cell: (r) => <span className="text-xs text-ink">{fmtDate(r.date)}</span> },
    { label: "Views", num: true, cell: (r) => (r.views ? <b className="tabular-nums text-ink">{num(r.views)}</b> : <span className="text-muted">-</span>) },
  ],
  detailTitle: (r) => r.title,
  detail: (r) => (
    <>
      <div className="flex flex-wrap items-center gap-2"><Pill label={r.status} /><Chip tone="sky">{r.category}</Chip><span className="text-xs text-muted">{fmtDate(r.date)}</span></div>
      <h3 className="text-lg font-extrabold leading-snug text-ink">{r.title}</h3>
      <p className="text-sm text-ink/90">{r.excerpt || "No summary written yet."}</p>
      <div className="flex flex-wrap gap-1.5">{(r.tags || "").split(",").filter((t) => t.trim()).map((t) => <Chip key={t}>{"#" + t.trim()}</Chip>)}</div>
      <div className="flex items-center justify-between rounded-2xl border border-line p-3">
        <Person name={r.author} sub="Author" />
        <p className="text-right text-xs text-muted"><b className="block text-base tabular-nums text-ink">{num(r.views)}</b>views</p>
      </div>
    </>
  ),
  form: {
    title: "Add post", sub: "Drafts stay private until their publish date.", wide: true,
    fields: [
      { name: "title", label: "Title", required: true, max: 120, col: 2 },
      { name: "category", label: "Category", type: "select", options: BLOG_CATS },
      { name: "author", label: "Author", type: "select", options: NAMES.slice(0, 8), default: NAMES[0] },
      { name: "status", label: "Status", type: "select", options: [["draft", "Draft"], ["scheduled", "Scheduled"], ["published", "Published"]] },
      { name: "date", label: "Publish date", type: "date", required: true },
      { name: "tags", label: "Tags", placeholder: "home, style", hint: "Comma separated.", col: 2, max: 80 },
      { name: "excerpt", label: "Summary", type: "textarea", rows: 3, max: 240, col: 2 },
    ],
  },
  bulk: [{ id: "pub", label: "Publish", icon: "ti-world-upload", set: { status: "published" } }, { id: "draft", label: "Draft", icon: "ti-pencil", set: { status: "draft" } }],
  export: [["ID", (r) => r.id], ["Title", (r) => r.title], ["Category", (r) => r.category], ["Author", (r) => r.author], ["Status", (r) => r.status], ["Date", (r) => r.date], ["Views", (r) => r.views]],
};

export default function BlogManagement() {
  return <EngineListPage cfg={cfg} />;
}
