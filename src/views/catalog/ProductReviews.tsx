import { useReducer, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { db, product as getProduct, save } from "@/core/data/catalog";
import { notify } from "@/core/ui/feedback";
import { confirmBox } from "@/components/prime/ConfirmBox";
import { useSelection } from "@/hooks/useSelection";
import { download, toCSV } from "@/utils/csv";
import { pct, plural } from "@/utils/format";
import BulkBar from "@/components/ui/BulkBar";
import Empty from "@/components/ui/Empty";
import KpiCards, { type Kpi } from "@/components/ui/KpiCards";
import Pager from "@/components/ui/Pager";
import ModuleHero from "@/components/module/ModuleHero";
import Aside from "./reviews/Aside";
import ReviewCard from "./reviews/ReviewCard";
import { applyReply, applyStatus, removeByIds, reviewsThisWeek } from "./reviews/data";
import FldSelect from "@/components/prime/FldSelect";

const TABS: [string, string][] = [["all", "All"], ["pending", "Pending"], ["approved", "Approved"], ["flagged", "Flagged"], ["rejected", "Rejected"]];
const time = (s: string) => new Date(s).getTime();
const SORTS: Record<string, (a: Review, b: Review) => number> = {
  new: (a, b) => time(b.date) - time(a.date), old: (a, b) => time(a.date) - time(b.date),
  high: (a, b) => b.rating - a.rating || time(b.date) - time(a.date), low: (a, b) => a.rating - b.rating || time(b.date) - time(a.date),
  helpful: (a, b) => b.helpful - a.helpful,
};
const STATUS_TOAST: Record<string, [string, "success" | "info" | "warn"]> = {
  approved: ["Review approved and published", "success"], rejected: ["Review rejected", "info"], flagged: ["Review flagged for another look", "warn"],
};
const persist = () => { if (!save()) notify.error("Storage is full, so this change will be lost on reload."); };

type Review = (typeof db.reviews)[number];

export default function ProductReviews() {
  "use no memo"; // reads the mutable catalog store during render
  const [params, setParams] = useSearchParams();
  const [, bump] = useReducer((x: number) => x + 1, 0);
  const [tab, setTab] = useState("all");
  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");
  const [product, setProductState] = useState(() => (getProduct(params.get("product") || "") ? params.get("product")! : ""));
  const [rating, setRating] = useState("");
  const [sort, setSort] = useState("new");
  const [pageRaw, setPage] = useState(1);
  const [per, setPer] = useState(6);
  const selection = useSelection();
  const timer = useRef<number>(0);
  const tabsRef = useRef<HTMLDivElement>(null);

  const setProduct = (id: string) => {
    setProductState(id);
    setParams((p) => { const n = new URLSearchParams(p); if (id) n.set("product", id); else n.delete("product"); return n; }, { replace: true });
  };
  const scrollTabs = (block: ScrollLogicalPosition) => tabsRef.current?.scrollIntoView({ behavior: "smooth", block });

  /* ---------------- data ---------------- */
  const needle = q.trim().toLowerCase();
  const matches = (r: Review, ignoreTab?: boolean) => {
    if (!ignoreTab && tab !== "all" && r.status !== tab) return false;
    if (product && r.productId !== product) return false;
    if (rating && r.rating !== Number(rating)) return false;
    if (needle) {
      const p = getProduct(r.productId);
      if (!(r.name + " " + r.title + " " + r.body + " " + r.city + " " + (p ? p.name : "")).toLowerCase().includes(needle)) return false;
    }
    return true;
  };
  const list = db.reviews.filter((r) => matches(r)).sort(SORTS[sort]);
  const filtersOn = !!(q || product || rating || sort !== "new");
  const pages = Math.max(1, Math.ceil(list.length / per));
  const page = Math.min(pageRaw, pages);
  const slice = list.slice((page - 1) * per, page * per);
  const pageIds = slice.map((r) => r.id);
  const selectedOnPage = pageIds.filter((id) => selection.has(id)).length;
  const hasPending = db.reviews.some((r) => r.status === "pending");

  const all = db.reviews, pending = all.filter((r) => r.status === "pending").length, appr = all.filter((r) => r.status === "approved");
  const avg = appr.length ? appr.reduce((s, r) => s + r.rating, 0) / appr.length : 0, replied = appr.filter((r) => r.reply).length;
  const week = reviewsThisWeek();
  const kpis: Kpi[] = [
    { label: "Total reviews", value: all.length, icon: "ti-messages", tone: "gold", delta: `${week} this week`, deltaIcon: "ti-trending-up", trend: [18, 22, 26, 29, 33, 37, 41], note: "Across all products" },
    { label: "Awaiting moderation", value: pending, icon: "ti-hourglass", tone: "clay", delta: pending ? "Needs action" : "Inbox zero", deltaTone: pending ? "chip-gold" : "chip-up", trend: [3, 5, 4, 7, 6, 8, 7], note: "Hidden until approved" },
    { label: "Average rating", value: avg, decimals: 2, suffix: " ★", icon: "ti-star", tone: "sage", delta: `${appr.length} approved`, deltaTone: "chip-sky", trend: [4.3, 4.3, 4.4, 4.4, 4.5, 4.4, 4.5], note: "Approved reviews only" },
    { label: "Reply rate", value: pct(replied, appr.length), suffix: "%", icon: "ti-message-reply", tone: "sky", delta: `${replied} replied`, deltaTone: "chip-sky", trend: [10, 14, 16, 18, 22, 24, 26], note: "Approved reviews with a store reply" },
  ];
  const productOptions = [...new Set(db.reviews.map((r) => r.productId))].map((id) => getProduct(id)).filter((p): p is NonNullable<typeof p> => !!p).sort((a, b) => a.name.localeCompare(b.name));

  /* ---------------- actions ---------------- */
  const reset = () => setPage(1);
  const setStatus = (ids: string[], status: string) => {
    applyStatus(ids, status);
    persist();
    const [msg, kind] = STATUS_TOAST[status];
    notify[kind](ids.length === 1 ? msg : `${ids.length} reviews ${status}`);
    bump();
  };
  const removeReviews = async (ids: string[]) => {
    if (!(await confirmBox({ title: ids.length === 1 ? "Delete this review?" : `Delete ${ids.length} reviews?`, message: "It will be removed permanently, along with any reply.", confirm: "Delete" }))) return false;
    removeByIds(ids);
    persist();
    notify.error(ids.length === 1 ? "Review deleted" : `${ids.length} reviews deleted`);
    bump();
    return true;
  };
  const bulkAction = async (act: string) => {
    const ids = [...selection.ids] as string[];
    if (act === "delete") { if (await removeReviews(ids)) selection.clear(); return; }
    setStatus(ids, act);
    selection.clear();
  };
  const reply = (id: string, text: string) => {
    const res = applyReply(id, text);
    if (!res) return;
    persist();
    notify.success(res.edited ? "Reply updated" : `Reply posted to ${res.name}`);
    bump();
  };
  const clearAll = () => {
    setTab("all"); setQInput(""); setQ(""); setRating(""); setSort("new"); setPage(1);
    if (product) setProduct("");
  };
  const approveAll = async () => {
    const ids = db.reviews.filter((r) => r.status === "pending").map((r) => r.id);
    if (!ids.length) return;
    if (!(await confirmBox({ title: `Approve ${plural(ids.length, "pending review")}?`, message: "They will be published on the storefront straight away.", confirm: "Approve all", tone: "warning", icon: "ti-checks" }))) return;
    setStatus(ids, "approved");
  };
  const exportCsv = () => {
    const rows: (string | number)[][] = [["ID", "Product", "Reviewer", "City", "Rating", "Title", "Review", "Status", "Verified", "Helpful", "Date", "Reply"]];
    list.forEach((r) => rows.push([r.id, getProduct(r.productId)?.name || "", r.name, r.city, r.rating, r.title, r.body, r.status, r.verified ? "yes" : "no", r.helpful, r.date.slice(0, 10), r.reply ? r.reply.text : ""]));
    download("reviews.csv", toCSV(rows));
    notify.info(`Exported ${rows.length - 1} reviews`);
  };

  const chips: [string, string, string][] = [];
  if (product) chips.push(["product", "Product", getProduct(product)?.name ?? ""]);
  if (rating) chips.push(["rating", "Rating", rating + " ★"]);

  return (
    <>
      <ModuleHero
        group="catalog" groupTo="products" current="productReviews" icon="ti-star" title="Product Reviews"
        description="Moderate what shoppers say before it goes live, answer feedback in the store’s voice, and spot the products that need attention."
        actions={<>
          <button type="button" className="btn-soft" hidden={!hasPending} onClick={approveAll}><i className="ti ti-checks" />Approve all pending</button>
          <button type="button" className="btn-primary btn-lg !rounded-xl font-bold shadow-lg shadow-primary/25" onClick={exportCsv}><i className="ti ti-file-export" />Export reviews</button>
        </>}
      />

      <KpiCards items={kpis} />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <section className="min-w-0 space-y-4" aria-label="Review inbox">
          <div className="oc rise rise-1 space-y-3 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div ref={tabsRef} className="tabs -ml-1" role="tablist" aria-label="Review status">
                {TABS.map(([k, l]) => (
                  <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? "is-active" : ""} onClick={() => { setTab(k); reset(); }}>
                    {l}<b>{db.reviews.filter((r) => (k === "all" || r.status === k) && matches(r, true)).length}</b>
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 text-xs text-muted">
                <input type="checkbox" className="cb" aria-label="Select all reviews on this page" checked={pageIds.length > 0 && selectedOnPage === pageIds.length}
                  ref={(el) => { if (el) el.indeterminate = selectedOnPage > 0 && selectedOnPage < pageIds.length; }} onChange={(e) => selection.many(pageIds, e.target.checked)} />
                Select page
              </label>
            </div>
            <div className="tb">
              <div className="sfld"><i className="ti ti-search" /><input type="search" className="fld" placeholder="Search reviews, names, text…" aria-label="Search reviews" autoComplete="off" value={qInput}
                onChange={(e) => { const v = e.target.value; setQInput(v); window.clearTimeout(timer.current); timer.current = window.setTimeout(() => { setQ(v); reset(); }, 160); }} /></div>
              <FldSelect className="fld fld-sm !w-auto max-w-[13rem]" aria-label="Filter by product" value={product} onChange={(e) => { setProduct(e.target.value); reset(); }}>
                <option value="">All products</option>{productOptions.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </FldSelect>
              <FldSelect className="fld fld-sm !w-auto" aria-label="Filter by rating" value={rating} onChange={(e) => { setRating(e.target.value); reset(); }}>
                <option value="">All ratings</option><option value="5">5 stars</option><option value="4">4 stars</option><option value="3">3 stars</option><option value="2">2 stars</option><option value="1">1 star</option>
              </FldSelect>
              <FldSelect className="fld fld-sm !w-auto" aria-label="Sort reviews" value={sort} onChange={(e) => { setSort(e.target.value); reset(); }}>
                <option value="new">Newest first</option><option value="old">Oldest first</option><option value="high">Highest rated</option><option value="low">Lowest rated</option><option value="helpful">Most helpful</option>
              </FldSelect>
              <button type="button" className="btn-soft ml-auto" hidden={!filtersOn} onClick={clearAll}><i className="ti ti-filter-off" />Clear</button>
            </div>
            <div className="flex flex-wrap gap-2 empty:hidden">
              {chips.map(([k, l, v]) => (
                <span key={k} className="filter-chip">{l}: {v}
                  <button type="button" aria-label={`Remove ${l} filter`} onClick={() => { if (k === "product") setProduct(""); else setRating(""); reset(); }}><i className="ti ti-x" /></button>
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {slice.length
              ? slice.map((r) => (
                <ReviewCard key={r.id} r={r} selected={selection.has(r.id)} onSelect={(on) => selection.toggle(r.id, on)}
                  onStatus={(s) => setStatus([r.id], s)} onDelete={() => removeReviews([r.id])} onReply={(t) => reply(r.id, t)} />
              ))
              : <div className="oc">
                  <Empty icon="ti-message-off" title={tab === "pending" && !filtersOn ? "Inbox zero" : "No reviews found"}
                    text={tab === "pending" && !filtersOn ? "Every review has been moderated. New ones will appear here." : "Nothing matches these filters."}
                    action={filtersOn || tab !== "all" ? <button type="button" className="btn-soft" onClick={clearAll}><i className="ti ti-filter-off" />Clear filters</button> : undefined} />
                </div>}
          </div>
          <div className="oc p-4" hidden={!list.length}>
            <Pager page={page} per={per} total={list.length} sizes={[6, 12, 24]} onChange={(s) => { setPage(s.page); setPer(s.per); scrollTabs("nearest"); }} />
          </div>
        </section>

        <aside className="min-w-0 space-y-5" aria-label="Review insights">
          <Aside rating={rating} onRate={(r) => { setRating(rating === r ? "" : r); reset(); }}
            onProduct={(id) => { setProduct(id); reset(); scrollTabs("center"); }}
            onCritical={() => { setTab("approved"); setSort("low"); reset(); scrollTabs("center"); notify.info("Showing approved reviews, lowest rated first"); }} />
        </aside>
      </div>

      <BulkBar count={selection.size} actions={[{ id: "approved", label: "Approve", icon: "ti-check" }, { id: "rejected", label: "Reject", icon: "ti-x" }, { id: "delete", label: "Delete", icon: "ti-trash", danger: true }]}
        onAction={bulkAction} onClear={selection.clear} />
    </>
  );
}
