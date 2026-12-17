import { useReducer, useState } from "react";
import { Link } from "react-router-dom";
import Empty from "@/components/ui/Empty";
import KpiCards, { type Kpi } from "@/components/ui/KpiCards";
import Switch from "@/components/ui/Switch";
import { confirmBox } from "@/components/prime/ConfirmBox";
import { all_routes } from "@/routes/all_routes";
import { brand, db, save, type Brand } from "@/core/data/catalog";
import { notify } from "@/core/ui/feedback";
import { download, toCSV } from "@/utils/csv";
import { fmtDate, moneyShort, pct, plural } from "@/utils/format";
import ModuleHero from "@/components/module/ModuleHero";
import { STORAGE_FULL, useDebounced, useStoredView } from "./taxonomy/hooks";
import BrandDialog from "./brands/BrandDialog";
import BrandLogo from "./brands/BrandLogo";
import { brandRows, filterBrands, site, type BrandRow, type BrandSort, type BrandStatus } from "./brands/model";
import FldSelect from "@/components/prime/FldSelect";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const done = () => { if (!save()) notify.error(STORAGE_FULL); };

function kpis(all: BrandRow[]): Kpi[] {
  const act = all.filter((r) => r.b.status === "active").length, feat = all.filter((r) => r.b.featured).length;
  const withP = all.filter((r) => r.n).length, rated = all.filter((r) => r.rating);
  const avg = rated.length ? rated.reduce((s, r) => s + r.rating, 0) / rated.length : 0;
  return [
    { label: "Brands", value: all.length, icon: "ti-award", tone: "gold", delta: `${new Set(all.map((r) => r.b.country)).size} countries`, deltaTone: "chip-sky", trend: [7, 8, 9, 10, 11, 12, 12], note: "Labels in your catalogue" },
    { label: "Active", value: act, icon: "ti-circle-check", tone: "sage", delta: pct(act, all.length) + "%", trend: [6, 7, 8, 9, 10, 11, 12], note: `${all.length - act} inactive` },
    { label: "Featured", value: feat, icon: "ti-star", tone: "plum", delta: "On homepage", deltaTone: "chip-gold", trend: [2, 3, 3, 4, 4, 5, 5], note: "Highlighted in the brand strip" },
    { label: "Avg. rating", value: avg, decimals: 2, suffix: " ★", icon: "ti-star", tone: "sky", delta: `${withP} stocked`, deltaTone: "chip-sky", trend: [4.3, 4.4, 4.4, 4.5, 4.5, 4.5, 4.6], note: "Weighted by review count" },
  ];
}

function FeatureBtn({ b, onClick, title }: { b: Brand; onClick: () => void; title?: string }) {
  return (
    <button type="button" className={`ibtn ${b.featured ? "is-on" : ""}`} aria-pressed={!!b.featured} aria-label={`${b.featured ? "Unfeature" : "Feature"} ${b.name}`} title={title} onClick={onClick}>
      {b.featured ? <span className="text-[1.05rem] leading-none" aria-hidden="true">★</span> : <i className="ti ti-star" />}
    </button>
  );
}

interface Actions { onEdit: (id: string) => void; onDelete: (id: string) => void; onFeature: (b: Brand) => void; onToggle: (b: Brand, on: boolean) => void }

function BrandCard({ r, a }: { r: BrandRow; a: Actions }) {
  const { b } = r;
  const web = site(b);
  return (
    <article className={`oc oc-hover flex flex-col p-5 ${b.status !== "active" ? "opacity-75" : ""}`}>
      <div className="flex items-start gap-3">
        <BrandLogo name={b.name} from={b.from} to={b.to} logo={b.logo} />
        <div className="min-w-0 flex-1">
          <h3 className="flex items-center gap-1.5 truncate text-sm font-extrabold text-ink">{b.name}</h3>
          <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-muted"><i className="ti ti-map-pin" />{b.country}{b.founded ? ` · Est. ${b.founded}` : ""}</p>
          {b.website && <a href={`https://${web}`} target="_blank" rel="noopener noreferrer" className="mt-0.5 inline-flex items-center gap-1 truncate text-[11px] font-semibold text-primary hover:underline">{web}<i className="ti ti-arrow-up-right" /></a>}
        </div>
        <FeatureBtn b={b} onClick={() => a.onFeature(b)} title={b.featured ? "Featured" : "Mark as featured"} />
      </div>
      <p className="mt-3 line-clamp-2 min-h-[2rem] text-[11.5px] leading-snug text-muted">{b.desc || "No description yet."}</p>
      <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="row-tint tone-gold py-2"><dt className="text-[10px] text-muted">Products</dt><dd className="text-sm font-extrabold tabular-nums text-ink">{r.n}</dd></div>
        <div className="row-tint tone-sage py-2"><dt className="text-[10px] text-muted">Revenue / mo</dt><dd className="text-sm font-extrabold tabular-nums text-ink">{moneyShort(r.rev)}</dd></div>
        <div className="row-tint tone-sky py-2"><dt className="text-[10px] text-muted">Rating</dt><dd className="text-sm font-extrabold tabular-nums text-ink">{r.rating ? r.rating.toFixed(1) + " ★" : "—"}</dd></div>
      </dl>
      <div className="mt-4 flex items-center gap-1.5 border-t border-line pt-3">
        <Switch checked={b.status === "active"} label={`${b.name} active`} onChange={(on) => a.onToggle(b, on)} /><span className="text-[11px] text-muted">{b.status === "active" ? "Active" : "Inactive"}</span>
        <Link to={`${all_routes.products}?brand=${b.id}`} className="btn-soft ml-auto !px-2.5 !py-1.5 text-[11px]"><i className="ti ti-package" />Products</Link>
        <button type="button" className="ibtn" onClick={() => a.onEdit(b.id)} aria-label={`Edit ${b.name}`}><i className="ti ti-pencil" /></button>
        <button type="button" className="ibtn is-danger" onClick={() => a.onDelete(b.id)} aria-label={`Delete ${b.name}`}><i className="ti ti-trash" /></button>
      </div>
    </article>
  );
}

function BrandTable({ rows, a }: { rows: BrandRow[]; a: Actions }) {
  return (
    <div className="-mx-4 overflow-x-auto sm:-mx-5">
      <table className="tbl min-w-[48rem]">
        <thead><tr><th scope="col" className="pl-5">Brand</th><th scope="col">Country</th><th scope="col" className="num">Products</th><th scope="col" className="num">Revenue / mo</th><th scope="col" className="num">Rating</th><th scope="col">Featured</th><th scope="col">Active</th><th scope="col">Added</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>
          {rows.map((r) => {
            const { b } = r;
            return (
              <tr key={b.id}>
                <td><div className="flex items-center gap-3"><BrandLogo name={b.name} from={b.from} to={b.to} logo={b.logo} size="2.6rem" /><div className="min-w-0"><p className="truncate text-[13px] font-bold text-ink">{b.name}</p><p className="truncate text-[11px] text-muted">{site(b) || "—"}</p></div></div></td>
                <td className="text-xs">{b.country}</td>
                <td className="num"><Link to={`${all_routes.products}?brand=${b.id}`} className="font-bold hover:text-primary">{r.n}</Link></td>
                <td className="num">{moneyShort(r.rev)}</td>
                <td className="num">{r.rating ? r.rating.toFixed(1) + " ★" : "—"}</td>
                <td><FeatureBtn b={b} onClick={() => a.onFeature(b)} /></td>
                <td><Switch checked={b.status === "active"} label={`${b.name} active`} onChange={(on) => a.onToggle(b, on)} /></td>
                <td className="whitespace-nowrap text-xs text-muted">{fmtDate(b.createdAt)}</td>
                <td><div className="flex justify-end gap-0.5 pr-2"><button type="button" className="ibtn" onClick={() => a.onEdit(b.id)} aria-label={`Edit ${b.name}`}><i className="ti ti-pencil" /></button><button type="button" className="ibtn is-danger" onClick={() => a.onDelete(b.id)} aria-label={`Delete ${b.name}`}><i className="ti ti-trash" /></button></div></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Brands: grid / list views, A–Z bar, featured + status toggles, add / edit dialog with logo upload. */
export default function Brands() {
  const [version, bump] = useReducer((x: number) => x + 1, 0);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<BrandStatus>("all");
  const [country, setCountry] = useState("");
  const [sort, setSort] = useState<BrandSort>("name");
  const [letter, setLetter] = useState("");
  const [view, setView] = useStoredView<"grid" | "list">("catalog:brands:view", ["grid", "list"], "grid");
  const [editing, setEditing] = useState<string | null>(null);
  const dq = useDebounced(q);

  const all = brandRows(version);
  const list = filterBrands(all, { q: dq, status, country, letter, sort });
  const have = new Set(all.map((r) => r.b.name[0].toUpperCase()));
  const countries = [...new Set(all.map((r) => r.b.country))].sort();

  const actions: Actions = {
    onEdit: setEditing,
    onFeature: (b) => {
      b.featured = !b.featured; done();
      (b.featured ? notify.success : notify.info)(b.featured ? `“${b.name}” is now featured` : `“${b.name}” removed from featured`);
      bump();
    },
    onToggle: (b, on) => {
      b.status = on ? "active" : "inactive"; done();
      (on ? notify.success : notify.info)(`“${b.name}” ${on ? "activated" : "deactivated"}`);
      bump();
    },
    onDelete: async (id) => {
      const b = brand(id);
      if (!b) return;
      const n = db.products.filter((p) => p.brandId === id).length;
      if (n) { notify.warn(`“${b.name}” has ${plural(n, "product")}. Reassign or delete them first.`); return; }
      if (!(await confirmBox({ title: `Delete “${b.name}”?`, message: "This can’t be undone.", confirm: "Delete brand" }))) return;
      db.brands = db.brands.filter((x) => x.id !== id);
      done();
      notify.error(`“${b.name}” deleted`);
      bump();
    },
  };

  const exportCsv = () => {
    const out: (string | number)[][] = [["Name", "Country", "Website", "Founded", "Status", "Featured", "Products", "Revenue / month", "Rating"]];
    list.forEach((r) => out.push([r.b.name, r.b.country, r.b.website, r.b.founded || "", r.b.status, r.b.featured ? "yes" : "no", r.n, Math.round(r.rev), r.rating ? r.rating.toFixed(2) : ""]));
    download("brands.csv", toCSV(out));
    notify.info(`Exported ${list.length} brands`);
  };

  return (
    <>
      <ModuleHero
        group="catalog" groupTo="products" current="brands" icon="ti-award" crumb="Brands" title="Brand Directory"
        description="The labels you sell. Feature your best partners, retire the ones you have phased out, and see which brands earn their shelf space."
        actions={<>
          <button type="button" className="btn-soft" onClick={exportCsv}><i className="ti ti-file-export" />Export</button>
          <button type="button" className="btn-primary btn-lg !rounded-xl font-bold shadow-lg shadow-primary/25" onClick={() => setEditing("")}><i className="ti ti-plus" />Add brand</button>
        </>}
      />
      <KpiCards items={kpis(all)} />
      <section className="oc rise rise-1" aria-label="Brand list">
        <div className="space-y-3 p-4 sm:p-5">
          <div className="tb">
            <div className="sfld"><i className="ti ti-search" /><input id="q" type="search" className="fld" placeholder="Search brands, countries…" aria-label="Search brands" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <FldSelect className="fld fld-sm !w-auto" aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value as BrandStatus)}><option value="all">All brands</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="featured">Featured</option></FldSelect>
            <FldSelect className="fld fld-sm !w-auto" aria-label="Filter by country" value={country} onChange={(e) => setCountry(e.target.value)}><option value="">All countries</option>{countries.map((c) => <option key={c}>{c}</option>)}</FldSelect>
            <FldSelect className="fld fld-sm !w-auto" aria-label="Sort brands" value={sort} onChange={(e) => setSort(e.target.value as BrandSort)}><option value="name">Name A–Z</option><option value="products">Most products</option><option value="revenue">Highest revenue</option><option value="rating">Top rated</option><option value="new">Newest first</option></FldSelect>
            <div className="ml-auto flex items-center gap-2">
              <span className="hidden text-xs text-muted sm:inline" aria-live="polite">{list.length} of {all.length}</span>
              <div className="view-toggle" role="group" aria-label="Layout">
                <button type="button" className={view === "grid" ? "is-active" : ""} aria-pressed={view === "grid"} aria-label="Grid view" title="Grid view" onClick={() => setView("grid")}><i className="ti ti-layout-grid" /></button>
                <button type="button" className={view === "list" ? "is-active" : ""} aria-pressed={view === "list"} aria-label="List view" title="List view" onClick={() => setView("list")}><i className="ti ti-list" /></button>
              </div>
            </div>
          </div>
          <div className="pill-scroll" role="group" aria-label="Filter by first letter">
            <button type="button" className={`letter ${letter === "" ? "is-active" : ""}`} onClick={() => setLetter("")}>All</button>
            {LETTERS.map((l) => <button key={l} type="button" className={`letter ${letter === l ? "is-active" : ""}`} disabled={!have.has(l)} aria-label={`Brands starting with ${l}`} onClick={() => setLetter(l)}>{l}</button>)}
          </div>
        </div>
        <div className="px-4 pb-5 sm:px-5">
          {!list.length ? (
            <Empty icon="ti-award-off" title="No brands found" text="Try a different search, letter or filter."
              action={<button type="button" className="btn-soft" onClick={() => { setQ(""); setStatus("all"); setCountry(""); setLetter(""); }}><i className="ti ti-filter-off" />Clear filters</button>} />
          ) : view === "grid" ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{list.map((r) => <BrandCard key={r.b.id} r={r} a={actions} />)}</div>
          ) : <BrandTable rows={list} a={actions} />}
        </div>
      </section>
      {editing !== null && <BrandDialog editing={editing} onClose={() => setEditing(null)} onSaved={bump} />}
    </>
  );
}
