"use no memo";
import { Chip, EngineListPage, IconTile, Pill, type ListConfig } from "@/components/engine";
import { rng } from "@/core/data/mstore";
import { cap, isoAgo, kp, linkOk, trend } from "./shared/helpers";

export interface MenuItem { id: string; label: string; url: string; location: string; order: number; visible: boolean; newTab: boolean; createdAt: string }

const menuSeed = (): MenuItem[] => {
  const H = [["Home", "/"], ["Shop", "/shop"], ["New arrivals", "/collections/new"], ["Categories", "/categories"], ["Deals", "/collections/deals"], ["Brands", "/brands"], ["Blog", "/blog"], ["Contact", "/contact"]];
  const F = [["About us", "/about"], ["FAQs", "/faqs"], ["Shipping policy", "/policies/shipping"], ["Returns and refunds", "/policies/returns"], ["Privacy policy", "/policies/privacy"], ["Terms of service", "/policies/terms"], ["Track order", "/track"], ["Careers", "/careers"], ["Store locator", "/stores"]];
  const r = rng(19);
  return [
    ...H.map(([label, url], i) => ({ id: "NM-" + (101 + i), label, url, location: "header", order: i + 1, visible: true, newTab: false })),
    ...F.map(([label, url], i) => ({ id: "NM-" + (201 + i), label, url, location: "footer", order: i + 1, visible: !r.chance(0.12), newTab: false })),
  ].map((m, i) => ({ ...m, createdAt: isoAgo(40 - i) }));
};

const cfg: ListConfig<MenuItem> = {
  group: "store", current: "navigationMenus", key: "menu-items", seed: menuSeed, idPrefix: "NM-", idStart: 101, title: "Navigation Menus", icon: "ti-menu-2", singular: "menu item",
  desc: "Edit the links in your storefront header and footer menus.", defaults: { location: "header", visible: true, newTab: false, order: 1 },
  kpis: (rows) => [
    kp("Menu items", rows.length, "ti-menu-2", "gold", "Header and footer", { trend: trend(11) }),
    kp("Header links", rows.filter((r) => r.location === "header").length, "ti-layout-navbar", "sky", "Main navigation", { trend: trend(12) }),
    kp("Footer links", rows.filter((r) => r.location === "footer").length, "ti-layout-bottombar", "sage", "Policies and help", { trend: trend(13) }),
    kp("Hidden", rows.filter((r) => !r.visible).length, "ti-eye-off", "clay", "Not shown to shoppers", { trend: trend(14) }),
  ],
  tabs: [["all", "All", () => true], ["header", "Header", (r) => r.location === "header"], ["footer", "Footer", (r) => r.location === "footer"]],
  search: ["label", "url"], per: 20,
  sorts: [["order", "Menu order", (a, b) => a.location.localeCompare(b.location) || a.order - b.order], ["label", "Label A-Z", (a, b) => a.label.localeCompare(b.label)]],
  reorder: { field: "order", sort: "order", scope: (r) => r.location, label: (r) => r.label },
  columns: [
    {
      label: "Label",
      cell: (r) => (
        <div className="flex items-center gap-3">
          <IconTile icon={r.location === "header" ? "ti-layout-navbar" : "ti-layout-bottombar"} tone={r.location === "header" ? "sky" : "sage"} size="2.25rem" />
          <p className="truncate text-[13px] font-bold text-ink">{r.label}</p>
        </div>
      ),
    },
    { label: "URL", cell: (r) => <><code className="rounded bg-surface-2 px-1.5 py-0.5 text-[11px] text-ink">{r.url}</code>{r.newTab && <> <i className="ti ti-external-link text-muted" title="Opens in a new tab" /></>}</> },
    { label: "Location", cell: (r) => <Chip tone={r.location === "header" ? "sky" : "up"}>{cap(r.location)}</Chip> },
    { label: "Order", num: true, key: "order" },
    { label: "Status", cell: (r) => (r.visible ? <Pill label="Visible" tone="success" /> : <Pill label="Hidden" tone="muted" />) },
  ],
  form: {
    title: "Add menu item", sub: "Links appear in order within their menu.",
    fields: [
      { name: "label", label: "Label", required: true, max: 30, col: 2 },
      { name: "url", label: "URL", required: true, placeholder: "/shop", col: 2, validate: linkOk, hint: "Use a path like /shop or a full https:// URL." },
      { name: "location", label: "Menu", type: "select", options: [["header", "Header"], ["footer", "Footer"]] },
      { name: "order", label: "Order", type: "number", min: 1, max: 99, step: 1, required: true },
      { name: "newTab", label: "Open in a new tab", type: "switch" },
      { name: "visible", label: "Visible", type: "switch", hint: "Hide it without deleting." },
    ],
  },
  bulk: [{ id: "show", label: "Show", icon: "ti-eye", set: { visible: true } }, { id: "hide", label: "Hide", icon: "ti-eye-off", set: { visible: false } }],
  export: [["ID", (r) => r.id], ["Label", (r) => r.label], ["URL", (r) => r.url], ["Menu", (r) => r.location], ["Order", (r) => r.order], ["Visible", (r) => (r.visible ? "Yes" : "No")]],
};

export default function NavigationMenus() {
  return <EngineListPage cfg={cfg} />;
}
