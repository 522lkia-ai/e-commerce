"use no memo";
/* SEO Settings (`seo` in `M_modules_pages_settings`): meta defaults, crawling rules and social sharing, with a
   search-result preview and a social-card preview that follow the unsaved values as you type. */
import type { Values } from "@/components/engine";
import SettingsForm, { type SettingsFormConfig } from "./shared/SettingsForm";
import { F, S, T, W, urlOk } from "./shared/fields";

const str = (v: Values[string] | undefined) => String(v ?? "");

function SeoPreview({ v }: { v: Values }) {
  const site = str(v.siteTitle) || "Dreams POS", page = "Wireless Studio Headphones";
  const title = (str(v.titleTemplate) || "%page% | %site%").replace("%page%", page).replace("%site%", site);
  const meta = str(v.metaDescription);
  const desc = meta || "Add a meta description to control how this page appears in search results.";
  const base = (str(v.canonicalBase) || "https://dreamspos.example").replace(/\/$/, ""), host = base.replace(/^https?:\/\//, "");
  const tOver = title.length > 60, dOver = desc.length > 160;
  const shown = title.length > 60 ? title.slice(0, 57) + "…" : title, d = dOver ? desc.slice(0, 157) + "…" : desc;
  return (
    <div className="rounded-2xl border border-line p-4">
      <p className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-muted"><i className="ti ti-brand-google" />Search result preview</p>
      <div className="flex items-center gap-2.5">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-2 text-[11px] font-extrabold text-primary">{site[0].toUpperCase()}</span>
        <div className="min-w-0"><p className="truncate text-xs font-semibold text-ink">{site}</p><p className="truncate text-[11px] text-muted">{host} › products › wireless-studio-headphones</p></div>
      </div>
      <p className="mt-1.5 text-[17px] font-medium leading-snug" style={{ color: "var(--color-primary)" }}>{shown}</p>
      <p className="mt-1 text-xs leading-relaxed text-muted">{d}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <span className={`chip ${tOver ? "chip-down" : "chip-up"}`}>Title {title.length}/60</span>
        <span className={`chip ${dOver || !meta ? "chip-down" : "chip-up"}`}>Description {meta.length}/160</span>
      </div>
    </div>
  );
}

function SocialPreview({ v }: { v: Values }) {
  const site = str(v.siteTitle) || "Dreams POS";
  const host = (str(v.canonicalBase) || "https://dreamspos.example").replace(/^https?:\/\//, "").replace(/\/$/, "");
  const big = v.twitterCard === "summary_large_image";
  return (
    <div className="rounded-2xl border border-line p-4">
      <p className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-muted"><i className="ti ti-share" />Social card preview</p>
      <div className={`overflow-hidden rounded-xl border border-line ${big ? "" : "flex"}`}>
        <div className={`${big ? "h-32 w-full" : "size-24 shrink-0"} grid place-items-center text-3xl font-black text-white`} style={{ background: "linear-gradient(135deg,#c98a1b,#e8a93a)" }}>{site[0].toUpperCase()}</div>
        <div className="min-w-0 p-3">
          <p className="truncate text-[10px] uppercase tracking-wide text-muted">{host}</p>
          <p className="truncate text-[13px] font-bold text-ink">{str(v.ogTitle) || site}</p>
          <p className="line-clamp-2 text-[11px] text-muted">{str(v.metaDescription)}</p>
        </div>
      </div>
    </div>
  );
}

const cfg: SettingsFormConfig = {
  group: "settings", current: "seoSettings", key: "seo-settings", title: "SEO Settings", icon: "ti-seo",
  desc: "Default meta tags, crawling rules and social sharing. Previews update as you type.",
  sections: [
    {
      title: "Meta defaults", desc: "Used when a page has no title or description of its own.", icon: "ti-tags", tone: "gold",
      extra: (v) => <div id="seo-prev"><SeoPreview v={v} /></div>,
      fields: [
        T("siteTitle", "Site name", { required: true, default: "Dreams POS", max: 40 }),
        T("titleTemplate", "Title template", { required: true, default: "%page% | %site%", hint: "Use %page% for the page title and %site% for the site name.", validate: (v) => (v && !String(v).includes("%page%") ? "Template must include %page%." : "") }),
        F("metaDescription", "Default meta description", "textarea", { col: 2, max: 200, rows: 3, default: "Premium electronics, fashion and home essentials with fast delivery across India.", hint: "Aim for 120 to 160 characters." }),
        T("keywords", "Default keywords", { default: "online store, electronics, fashion, home", col: 2 }),
        F("canonicalBase", "Canonical base URL", "url", { required: true, default: "https://dreamspos.example", validate: urlOk, col: 2 }),
      ],
    },
    {
      title: "Crawling & indexing", desc: "Tell search engines what to index.", icon: "ti-robot", tone: "sky", fields: [
        S("robots", "Default robots directive", [["index,follow", "Index, follow"], ["noindex,follow", "No index, follow links"], ["noindex,nofollow", "No index, no follow"]], { default: "index,follow" }),
        S("sitemapFreq", "Sitemap change frequency", [["daily", "Daily"], ["weekly", "Weekly"], ["monthly", "Monthly"]], { default: "daily" }),
        W("sitemapOn", "Generate XML sitemap", { default: true, hint: "Published at /sitemap.xml." }),
        W("noindexSearch", "Hide internal search results", { default: true, hint: "Adds noindex to /search pages." }),
        F("robotsTxt", "robots.txt", "textarea", { col: 2, rows: 4, max: 400, default: "User-agent: *\nDisallow: /admin\nDisallow: /cart\nSitemap: https://dreamspos.example/sitemap.xml" }),
      ],
    },
    {
      title: "Social sharing", desc: "Open Graph and Twitter card defaults.", icon: "ti-share", tone: "sage",
      extra: (v) => <div id="soc-prev"><SocialPreview v={v} /></div>,
      fields: [
        T("ogTitle", "Share title", { default: "Dreams POS: shop smarter", max: 70 }),
        S("twitterCard", "Card type", [["summary_large_image", "Large image"], ["summary", "Summary"]], { default: "summary_large_image" }),
        F("ogImage", "Default share image URL", "url", { default: "https://dreamspos.example/share.jpg", validate: urlOk }),
        T("twitterHandle", "X / Twitter handle", { default: "@dreamspos", validate: (v) => (v && !/^@\w{1,15}$/.test(String(v)) ? "Use @ followed by up to 15 letters, numbers or underscores." : "") }),
      ],
    },
  ],
};

export default function SeoSettings() {
  return <SettingsForm cfg={cfg} />;
}
