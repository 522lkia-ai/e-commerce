"use no memo";
import { EngineListPage, IconTile, Pill, type ListApi, type ListConfig } from "@/components/engine";
import { coll, rng } from "@/core/data/mstore";
import { isoAgo, kp, trend } from "./shared/helpers";

export interface HomeSection { id: string; name: string; type: string; position: number; visible: boolean; items: number; createdAt: string }

const SEC_TYPES: Record<string, string> = { "Hero slider": "ti-slideshow", "Featured products": "ti-star", "Category grid": "ti-layout-grid", "Banner strip": "ti-photo", Testimonials: "ti-quote", Newsletter: "ti-mail", "Brand logos": "ti-building-store", "Blog posts": "ti-news", "Countdown deal": "ti-clock", Video: "ti-player-play" };

const sectionSeed = (): HomeSection[] => {
  const rows = [["Main hero slider", "Hero slider"], ["Shop by category", "Category grid"], ["Trending now", "Featured products"], ["Free shipping strip", "Banner strip"], ["Flash deal countdown", "Countdown deal"], ["New arrivals", "Featured products"], ["Top brands", "Brand logos"], ["Seasonal promotion", "Banner strip"], ["Best sellers", "Featured products"], ["Brand story video", "Video"], ["What customers say", "Testimonials"], ["Home and living picks", "Featured products"], ["From the blog", "Blog posts"], ["Gift guide", "Category grid"], ["Join the newsletter", "Newsletter"]];
  const r = rng(77);
  return rows.map(([name, type], i) => ({ id: "HS-" + (101 + i), name, type, position: i + 1, visible: r.chance(0.85), items: r.int(3, 12), createdAt: isoAgo(30 - i) }));
};
const KEY = "homepage-sections";

const sortedSections = (a: ListApi<HomeSection>) => a.rows.slice().sort((x, y) => x.position - y.position);
const moveSection = (dir: number) => (r: HomeSection, a: ListApi<HomeSection>): void | false => {
  const list = sortedSections(a), i = list.indexOf(r), j = i + dir;
  if (j < 0 || j >= list.length) return false;
  [list[i], list[j]] = [list[j], list[i]];
  list.forEach((x, k) => { x.position = k + 1; });
  a.toast(`Moved "${r.name}" to position ${j + 1}`, "info");
};

const cfg: ListConfig<HomeSection> = {
  group: "store", current: "homepageSections", key: KEY, seed: sectionSeed, idPrefix: "HS-", idStart: 101, title: "Homepage Sections", icon: "ti-layout-board", singular: "section",
  desc: "Arrange the blocks that make up your storefront homepage, top to bottom.", defaults: { visible: true, items: 6, type: "Featured products" },
  kpis: (rows) => [
    kp("Sections", rows.length, "ti-layout-board", "gold", "On the homepage", { trend: trend(5) }),
    kp("Visible", rows.filter((r) => r.visible).length, "ti-eye", "sage", "Shown to shoppers", { trend: trend(6) }),
    kp("Hidden", rows.filter((r) => !r.visible).length, "ti-eye-off", "clay", "Saved but not live", { trend: trend(7) }),
    kp("Section types", new Set(rows.map((r) => r.type)).size, "ti-category", "sky", "Distinct layouts", { trend: trend(8) }),
  ],
  filters: [{ key: "type", label: "All types", options: Object.keys(SEC_TYPES) }, { key: "visible", label: "Any visibility", options: [["yes", "Visible"], ["no", "Hidden"]], get: (r) => (r.visible ? "yes" : "no") }],
  search: ["name", "type"], per: 20,
  sorts: [["pos", "Position", (a, b) => a.position - b.position]],
  reorder: { field: "position", sort: "pos", label: (r) => r.name },
  columns: [
    { label: "Pos", num: true, cell: (r) => <span className="inline-grid size-7 place-items-center rounded-lg bg-surface-2 text-xs font-extrabold tabular-nums text-ink">{r.position}</span> },
    {
      label: "Section",
      cell: (r) => (
        <div className="flex items-center gap-3">
          <IconTile icon={SEC_TYPES[r.type] || "ti-layout-board"} tone="gold" size="2.25rem" />
          <div className="min-w-0"><p className="truncate text-[13px] font-bold text-ink">{r.name}</p><p className="text-[11px] text-muted">{r.type}</p></div>
        </div>
      ),
    },
    { label: "Items", num: true, key: "items" },
    { label: "Visibility", cell: (r) => (r.visible ? <Pill label="Visible" tone="success" /> : <Pill label="Hidden" tone="muted" />) },
  ],
  form: {
    title: "Add section", sub: "Choose a layout and where it sits on the page.",
    fields: [
      { name: "name", label: "Section title", required: true, max: 50, col: 2 },
      { name: "type", label: "Type", type: "select", options: Object.keys(SEC_TYPES) },
      { name: "position", label: "Position", type: "number", min: 1, max: 99, required: true, step: 1 },
      { name: "items", label: "Items shown", type: "number", min: 0, max: 24, required: true, step: 1 },
      { name: "visible", label: "Visible on homepage", type: "switch", hint: "Hidden sections keep their position." },
    ],
  },
  onSave: (r, _isNew, api) => {
    r.position = Math.max(1, Math.round(r.position || 1));
    const others = api.rows.filter((x) => x !== r).sort((x, y) => x.position - y.position);
    others.splice(Math.min(r.position - 1, others.length), 0, r);
    others.forEach((x, i) => { x.position = i + 1; });
  },
  actions: [
    { id: "up", icon: "ti-arrow-up", label: "Move up", show: (r) => r.position > 1, run: moveSection(-1) },
    { id: "down", icon: "ti-arrow-down", label: "Move down", show: (r) => r.position < Math.max(...coll<HomeSection>(KEY, sectionSeed).map((x) => x.position)), run: moveSection(1) },
    { id: "vis", icon: "ti-eye", label: "Show or hide", run: (r, a) => { r.visible = !r.visible; a.toast(r.visible ? "Section is now visible" : "Section hidden", "info"); } },
  ],
  bulk: [{ id: "show", label: "Show", icon: "ti-eye", set: { visible: true } }, { id: "hide", label: "Hide", icon: "ti-eye-off", set: { visible: false } }],
  export: [["ID", (r) => r.id], ["Section", (r) => r.name], ["Type", (r) => r.type], ["Position", (r) => r.position], ["Visible", (r) => (r.visible ? "Yes" : "No")]],
};

export default function HomepageSections() {
  return <EngineListPage cfg={cfg} />;
}
