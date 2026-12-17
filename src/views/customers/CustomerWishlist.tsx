"use no memo";
import { Link } from "react-router-dom";
import { all_routes } from "@/routes/all_routes";
import { Avatar, ListPage, Section } from "@/components/shop";
import Chip from "@/components/ui/Chip";
import Thumb from "@/components/ui/Thumb";
import { allProducts, cat as catOf, db as cdb, type EnrichedProduct } from "@/core/data/catalog";
import { db, uid, type Customer } from "@/core/data/shop";
import { ago, money, num, pct } from "@/utils/format";
import { DAY } from "./shared/common";

type Row = EnrichedProduct & { customers: Customer[]; count: number; added: number };

const hash = (s: string) => [...s].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
const rows = (): Row[] => {
  const prods = allProducts(), map = new Map<string, Customer[]>();
  db.customers.forEach((c) => (c.wishlist || []).forEach((pid) => { if (!map.has(pid)) map.set(pid, []); map.get(pid)!.push(c); }));
  const out: Row[] = [];
  map.forEach((cs, pid) => { const p = prods.find((x) => x.id === pid); if (p) out.push({ ...p, customers: cs, count: cs.length, added: Date.now() - ((hash(pid) % 25) + 1) * DAY }); });
  return out;
};
const Stack = ({ cs }: { cs: Customer[] }) => (
  <div className="flex items-center">
    <div className="flex -space-x-2">{cs.slice(0, 4).map((c) => <span key={c.id} className="rounded-[0.9rem] ring-2 ring-surface"><Avatar c={c} size="1.9rem" /></span>)}</div>
    <b className="ml-2.5 text-xs text-ink">{cs.length}</b>
  </div>
);

/** Customer Wishlist (/customer-wishlist): products customers saved, send an offer, clear from lists, CSV. */
export default function CustomerWishlist() {
  return (
    <ListPage<Row>
      group="customers" current="customerWishlist" title="Customer Wishlist" icon="ti-heart" groupTo="customers"
      description="Products customers have saved for later. Win them back with an offer when stock lands or the price drops."
      pageKey="wishlist" noun="product" searchPlaceholder="Search wishlisted products…" minWidth="56rem"
      rows={rows}
      empty={{ icon: "ti-heart-off", title: "No wishlists yet", text: "Products customers save will be listed here." }}
      kpis={(all) => {
        const total = all.reduce((s, p) => s + p.count, 0), withList = db.customers.filter((c) => (c.wishlist || []).length).length;
        return [
          { label: "Wishlisted products", value: all.length, icon: "ti-heart", tone: "clay", delta: "In " + total + " lists", deltaTone: "chip-sky", trend: [10, 12, 13, 15, 16, 18, all.length], note: "Unique catalogue items" },
          { label: "Wishlist items", value: total, icon: "ti-list-check", tone: "gold", trend: [20, 24, 26, 30, 33, 36, total], note: "Saves across all customers" },
          { label: "Customers with a list", value: withList, icon: "ti-users", tone: "sage", delta: pct(withList, db.customers.length) + "%", trend: [8, 10, 11, 13, 14, 15, withList], note: "Of all customers" },
          { label: "Wanted but out of stock", value: all.filter((p) => p.state === "out").length, icon: "ti-alert-triangle", tone: "plum", delta: "Restock", deltaTone: "chip-down", trend: [1, 2, 1, 2, 3, 2, 2], note: "Notify them when stock lands" },
        ];
      }}
      tabs={[["ok", "In stock", (p) => p.state === "ok"], ["low", "Low stock", (p) => p.state === "low"], ["out", "Out of stock", (p) => p.state === "out"]]}
      filters={[{ id: "cat", label: "Category", all: "All categories", options: () => cdb.categories.map((c) => [c.id, c.name] as const), test: (p, v) => p.catId === v }]}
      sorts={{
        most: ["Most wanted", (a, b) => b.count - a.count],
        recent: ["Recently added", (a, b) => b.added - a.added],
        price: ["Price: high to low", (a, b) => b.price - a.price],
        name: ["Name A–Z", (a, b) => a.name.localeCompare(b.name)],
      }}
      search={(p) => [p.name, p.sku, catOf(p.catId)?.name].join(" ")}
      columns={[
        {
          h: "Product", render: (p) => (
            <Link to={`${all_routes.productDetails}?id=${p.id}`} className="group flex items-center gap-3">
              <Thumb image={p.image} icon={p.icon} tone={p.tone} />
              <div className="min-w-0"><p className="max-w-[15rem] truncate text-[13px] font-bold text-ink transition group-hover:text-primary">{p.name}</p><p className="text-[11px] text-muted">{p.sku}</p></div>
            </Link>
          ),
        },
        { h: "Category", render: (p) => <span className="text-xs font-semibold">{catOf(p.catId)?.name || "—"}</span> },
        { h: "Price", cls: "num", render: (p) => <b>{money(p.price)}</b> },
        { h: "Stock", render: (p) => <div className="flex items-center gap-1.5"><Chip status={p.state} /><span className="text-[11px] text-muted">{num(p.total)}</span></div> },
        { h: "Wishlisted by", render: (p) => <Stack cs={p.customers} /> },
        { h: "Last added", render: (p) => <span className="whitespace-nowrap text-xs text-muted">{ago(new Date(p.added).toISOString())}</span> },
      ]}
      actions={[
        {
          id: "offer", icon: "ti-send", label: "Send offer", primary: true, run: async (p, api) => {
            const v = await api.form({ title: "Send an offer", sub: `${p.name} · ${p.count} customers`, icon: "ti-send", size: "sm", fields: [{ id: "discount", label: "Discount", type: "number", min: 1, max: 90, suffix: "%", required: true }, { id: "message", label: "Message", type: "textarea", rows: 3, placeholder: "Your wishlist pick is waiting for you…" }] }, { discount: 10, message: `Good news! ${p.name} is waiting on your wishlist.` });
            if (!v) return;
            (db.wishlistOffers ||= []).unshift({ id: uid("wo"), productId: p.id, name: p.name, discount: Number(v.discount), message: String(v.message ?? ""), count: p.count, at: new Date().toISOString() });
            api.done(`Offer sent to ${p.count} customer${p.count === 1 ? "" : "s"}`);
          },
        },
        {
          id: "clear", icon: "ti-heart-off", label: "Remove from wishlists", danger: true, run: async (p, api) => {
            if (!(await api.confirm({ title: `Remove “${p.name}” from ${p.count} wishlists?`, message: "Customers will no longer see it saved.", confirm: "Remove" }))) return;
            db.customers.forEach((c) => { c.wishlist = (c.wishlist || []).filter((x) => x !== p.id); });
            api.done("Removed from all wishlists", "info");
          },
        },
      ]}
      detail={(p, api) => ({
        thumb: <Thumb image={p.image} icon={p.icon} tone={p.tone} size="2.9rem" />, title: p.name, sub: `${p.sku} · ${money(p.price)}`,
        body: (
          <>
            <div className="flex items-center gap-2"><Chip status={p.state} /><span className="text-xs text-muted">{num(p.total)} in stock</span></div>
            <Section title={`Wishlisted by ${p.count}`}>
              {p.customers.map((c) => (
                <Link key={c.id} to={`${all_routes.customerDetails}?id=${c.id}`} className="li-row mb-2">
                  <Avatar c={c} size="2.2rem" />
                  <div className="min-w-0 flex-1"><b className="block truncate text-xs text-ink">{c.name}</b><span className="text-[11px] text-muted">{c.city}</span></div>
                  <i className="ti ti-chevron-right text-muted" />
                </Link>
              ))}
            </Section>
          </>
        ),
        foot: (
          <>
            <button type="button" className="btn-primary !rounded-xl !px-3.5 !py-2" onClick={() => void api.run("offer", p)}><i className="ti ti-send" />Send offer</button>
            <button type="button" className="btn-soft" onClick={() => void api.run("clear", p)}><i className="ti ti-heart-off" />Clear</button>
          </>
        ),
      })}
      csv={{ file: "wishlist.csv", head: ["Product", "SKU", "Price", "Stock", "Wishlisted by", "Customers"], row: (p) => [p.name, p.sku, p.price, p.total, p.count, p.customers.map((c) => c.name).join("; ")] }}
    />
  );
}
