"use no memo";
/* Users & Access shared data (the data block of `M_modules_pages_access`).
   Roles, admin users, the role × permission matrix and the two logs are shared mstore collections, so every
   access page stays consistent. Demo data only: none of this is wired into the app's real auth/route guard. */
import { useEffect } from "react";
import { ago, coll, emailOf, rng } from "@/core/data/mstore";

/* ---------------- shared data ---------------- */
export const MODS: readonly (readonly [key: string, label: string, icon: string, sub: string])[] = [
  ["catalog", "Catalog", "ti-box", "Products, categories, brands, stock"],
  ["orders", "Orders", "ti-shopping-cart", "Order processing and fulfilment"],
  ["customers", "Customers", "ti-users", "Profiles, groups, wishlists"],
  ["payments", "Payments", "ti-credit-card", "Transactions, refunds, payouts"],
  ["shipping", "Shipping", "ti-truck", "Zones, carriers, tracking"],
  ["marketing", "Marketing", "ti-speakerphone", "Coupons, campaigns, flash sales"],
  ["reports", "Reports", "ti-chart-bar", "Sales, inventory and revenue reports"],
  ["store", "Store", "ti-building-store", "Storefront content and menus"],
  ["support", "Support", "ti-headset", "Tickets, chat and FAQs"],
  ["access", "Access", "ti-shield-lock", "Admin users, roles and logs"],
  ["settings", "Settings", "ti-settings", "Store-wide configuration"],
];
export const ACTS: readonly (readonly [key: string, label: string])[] = [["view", "View"], ["create", "Create"], ["edit", "Edit"], ["delete", "Delete"]];
export const TOTAL = MODS.length * ACTS.length;
const L2A: Record<string, string> = { v: "view", c: "create", e: "edit", d: "delete" };
export const TONE_CHIP: Record<string, string> = { gold: "chip-gold", sage: "chip-up", sky: "chip-sky", clay: "chip-down", plum: "chip-muted" };
export const TONE_HEX: Record<string, string> = { gold: "#c98a1b", sage: "#4f9a6a", sky: "#4f86b5", clay: "#d0643f", plum: "#8a5fb0" };
export const TONES: [string, string][] = [["gold", "Gold"], ["sage", "Sage"], ["sky", "Sky"], ["clay", "Clay"], ["plum", "Plum"]];
export const OWNER = "ROLE-1";

/* ---------------- types ---------------- */
export interface Role { id: string; name: string; tone: string; desc: string; builtin: boolean; createdAt: string; clone?: string }
export interface RolePerms { id: string; perms: string[] }
export interface AdminUser { id: string; name: string; email: string; role: string; status: string; twofa: boolean; lastLogin: string | null; createdAt: string }
export interface AuditRow { id: string; event: string; severity: string; entityType: string; entity: string; actor: string; ip: string; before: string; after: string; at: string }
export interface ActivityRow { id: string; user: string; module: string; action: string; text: string; ip: string; device: string; at: string }

/* ---------------- roles + permissions ---------------- */
const ROLE_SEED: [string, string, string, boolean, Record<string, string>][] = [
  ["Owner", "gold", "Full control of the store, billing and security.", true, Object.fromEntries(MODS.map((m) => [m[0], "vced"]))],
  ["Store Manager", "sky", "Runs daily operations across catalog, orders and staff.", true, { catalog: "vced", orders: "vced", customers: "vced", payments: "vce", shipping: "vced", marketing: "vced", reports: "vc", store: "vce", support: "vced", access: "v", settings: "v" }],
  ["Cashier", "sage", "Rings up sales at the counter and looks up customers.", false, { catalog: "v", orders: "vc", customers: "vc", payments: "vc" }],
  ["Inventory Clerk", "clay", "Maintains stock levels, products and inbound shipments.", false, { catalog: "vce", orders: "v", shipping: "v", reports: "v" }],
  ["Support Agent", "plum", "Answers customers, handles tickets and returns.", false, { orders: "ve", customers: "ve", payments: "v", shipping: "v", support: "vced" }],
  ["Marketing Lead", "sky", "Owns promotions, campaigns and storefront content.", false, { catalog: "v", customers: "v", marketing: "vced", reports: "v", store: "ve" }],
  ["Accountant", "sage", "Reconciles payments, taxes and financial reports.", false, { orders: "v", customers: "v", payments: "ve", reports: "vc", settings: "v" }],
];
export const roles = (): Role[] => coll<Role>("roles", () => ROLE_SEED.map((r, i) => ({ id: "ROLE-" + (i + 1), name: r[0], tone: r[1], desc: r[2], builtin: r[3], createdAt: ago(120 - i * 9) })));
export const perms = (): RolePerms[] => {
  roles();
  return coll<RolePerms>("role-perms", () => ROLE_SEED.map((r, i) => ({ id: "ROLE-" + (i + 1), perms: Object.entries(r[4]).flatMap(([m, s]) => [...s].map((l) => m + "." + L2A[l])) })));
};
export const permsOf = (id: string): string[] => { const r = perms().find((x) => x.id === id); return r ? r.perms : []; };

/* ---------------- admin users ---------------- */
export const USER_SEED: [string, number, string, number, number | null, number][] = [
  ["Vikram Singh", 1, "active", 1, 0, 2], ["Meera Iyer", 2, "active", 1, 0, 6], ["Ananya Rao", 2, "active", 1, 1, 4], ["Rohan Mehta", 3, "active", 0, 0, 1],
  ["Kavya Nair", 3, "active", 1, 2, 3], ["Arjun Kapoor", 4, "active", 0, 1, 9], ["Sneha Patel", 5, "active", 1, 0, 11], ["Imran Sheikh", 6, "active", 1, 3, 2],
  ["Divya Menon", 7, "active", 1, 0, 8], ["Karthik Raj", 3, "suspended", 0, 21, 4], ["Pooja Verma", 5, "invited", 0, null, 0],
];
export const users = (): AdminUser[] => coll<AdminUser>("admin-users", () => USER_SEED.map((u, i) => ({
  id: "USR-" + (1001 + i), name: u[0], email: emailOf(u[0]), role: "ROLE-" + u[1], status: u[2], twofa: !!u[3], lastLogin: u[4] == null ? null : ago(u[4], u[5]), createdAt: ago(200 - i * 11),
})));

const ipOf = (ui: number) => `103.${21 + ui * 7}.${(ui * 37) % 250}.${(ui * 13) % 250 + 2}`;

/* ---------------- audit logs ---------------- */
const AUD_T: [string, string, string, string[] | null, string, string][] = [
  ["Role permissions changed", "warning", "Role", ["Cashier", "Inventory Clerk", "Support Agent", "Accountant"], "orders.delete: off", "orders.delete: on"],
  ["Admin user suspended", "warning", "User", null, "status: active", "status: suspended"],
  ["Failed sign-in burst (5 attempts)", "critical", "User", null, "failed attempts: 0", "failed attempts: 5, account locked 15 min"],
  ["Two-factor disabled", "critical", "User", null, "2FA: on", "2FA: off"],
  ["Payment gateway key rotated", "warning", "Setting", ["Razorpay", "Stripe"], "key id: rzp_test_****a91f", "key id: rzp_test_****c27d"],
  ["Product price updated", "info", "Product", ["Aero Runner Sneakers", "Classic Denim Jacket", "Studio Headphones", "Linen Shirt"], "price: ₹1,299", "price: ₹1,199"],
  ["Tax rate changed", "warning", "Setting", ["GST standard rate"], "rate: 12%", "rate: 18%"],
  ["Product deleted", "info", "Product", ["Test Item (draft)", "Holiday Mug Set", "Canvas Tote"], "status: draft", "deleted"],
  ["Refund approved above limit", "warning", "Order", ["ORD-1042", "ORD-1067", "ORD-1088"], "refund limit: ₹5,000", "refund: ₹7,450 (override)"],
  ["Maintenance mode toggled", "warning", "Setting", ["Maintenance mode"], "maintenance: off", "maintenance: on"],
  ["Customer data exported", "warning", "Customer", ["All customers (CSV)", "VIP group (CSV)"], "export: none", "export: 1,248 rows"],
  ["API key created", "info", "Setting", ["Shiprocket sync key", "Analytics read key"], "keys: 2", "keys: 3"],
  ["Bulk delete of products", "critical", "Product", ["14 products"], "products: 212", "products: 198"],
  ["Role created", "info", "Role", ["Seasonal Staff"], "role: none", "role: Seasonal Staff (0 permissions)"],
  ["Store currency changed", "warning", "Setting", ["Currency"], "currency: USD", "currency: INR"],
];
export const auditRows = (): AuditRow[] => coll<AuditRow>("audit-logs", () => {
  const r = rng(4107), us = users().filter((u) => u.status !== "invited"), owners = us.filter((u) => u.role !== "ROLE-3" && u.role !== "ROLE-4");
  return Array.from({ length: 36 }, (_, i) => {
    const t = r.pick(AUD_T), actor = r.pick(t[1] === "critical" ? owners : us), ui = USER_SEED.findIndex((u) => u[0] === actor.name);
    const ent = t[3] ? r.pick(t[3]) : r.pick(us).name;
    return { id: "AUD-" + (5001 + i), event: t[0], severity: t[1], entityType: t[2], entity: ent, actor: actor.name, ip: ipOf(ui), before: t[4], after: t[5], at: ago(i * 0.85 + r(), r.int(0, 20)) };
  }).sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()).map((x, i) => ({ ...x, id: "AUD-" + (5036 - i) }));
});

/* ---------------- activity logs ---------------- */
export const ACT_T: Record<string, [string, ...[string, string][]]> = {
  Catalog: ["Store Manager,Inventory Clerk", ["Created", "product “Aero Runner Sneakers”"], ["Updated", "price of “Classic Denim Jacket”"], ["Updated", "stock for 12 variants"], ["Deleted", "draft product “Test Item”"], ["Created", "category “Monsoon Edit”"]],
  Orders: ["Store Manager,Cashier,Support Agent", ["Created", "order ORD-1042 at counter"], ["Updated", "order ORD-1038 status to Shipped"], ["Updated", "order ORD-1051 shipping address"], ["Viewed", "order ORD-1027"], ["Exported", "orders for the last 30 days"]],
  Customers: ["Support Agent,Store Manager", ["Updated", "customer profile of Neha Gupta"], ["Created", "customer group “VIP”"], ["Viewed", "customer Rahul Khanna"], ["Exported", "customer list"]],
  Payments: ["Accountant,Store Manager", ["Updated", "refund RF-204 to Approved"], ["Created", "payout PO-318"], ["Viewed", "transaction TX-88213"], ["Exported", "transactions for October"]],
  Shipping: ["Store Manager,Inventory Clerk", ["Updated", "shipping zone “South India”"], ["Created", "shipment SH-4410"], ["Updated", "delivery partner rates"]],
  Marketing: ["Marketing Lead", ["Created", "coupon DIWALI20"], ["Updated", "flash sale “Weekend Drop”"], ["Created", "email campaign “Festive Preview”"], ["Deleted", "expired coupon NEWYEAR10"]],
  Reports: ["Accountant,Store Manager,Owner", ["Viewed", "revenue report"], ["Exported", "sales report (CSV)"], ["Viewed", "inventory report"]],
  Store: ["Marketing Lead,Store Manager", ["Updated", "homepage banner"], ["Created", "CMS page “Shipping Policy”"], ["Updated", "navigation menu"]],
  Support: ["Support Agent", ["Updated", "ticket TK-2201 to Resolved"], ["Created", "FAQ “How do returns work?”"], ["Viewed", "ticket TK-2214"]],
  Access: ["Owner", ["Created", "admin user Pooja Verma"], ["Updated", "role “Cashier” permissions"], ["Updated", "user Karthik Raj to Suspended"]],
  Settings: ["Owner,Store Manager", ["Updated", "tax settings"], ["Updated", "email settings"], ["Updated", "general settings"]],
};
const DEVS = ["Chrome · Windows", "Safari · macOS", "Chrome · Android", "Edge · Windows", "Firefox · Linux", "Safari · iPhone"];
export const activity = (): ActivityRow[] => coll<ActivityRow>("activity-logs", () => {
  const r = rng(9021), us = users().filter((u) => u.status !== "invited"), mods = Object.keys(ACT_T);
  return Array.from({ length: 52 }, (_, i) => {
    let mod = r.pick(mods), act: string, text: string, u: AdminUser;
    if (r.chance(0.16)) { mod = "Access"; act = "Login"; text = "signed in"; u = r.pick(us); }
    else {
      const t = ACT_T[mod], pool = us.filter((x) => t[0].split(",").includes(roleName(x.role)));
      u = r.pick(pool.length ? pool : us);
      [act, text] = r.pick(t.slice(1) as [string, string][]);
    }
    const ui = USER_SEED.findIndex((x) => x[0] === u.name);
    return { id: "ACT-" + (7001 + i), user: u.name, module: mod, action: act, text, ip: ipOf(ui), device: DEVS[ui % DEVS.length], at: ago(0, 0.2 + i * 2.6 + r() * 2) };
  });
});

/* ---------------- shared cells ---------------- */
export const roleName = (id: string | undefined): string => roles().find((r) => r.id === id)?.name || "Unknown";
export const lastOwner = (row: AdminUser): boolean =>
  row.role === OWNER && row.status !== "suspended" && users().filter((u) => u.role === OWNER && u.status !== "suspended").length <= 1;
export const uniq = (arr: string[]): string[] => [...new Set(arr)].sort();

/* The engine has no hook for "which row is being edited", so (like the original) track it with a capture listener. */
let editingId: string | null = null;
export const getEditingId = (): string | null => editingId;
/** Records the row id when a list row's Edit button is clicked and clears it on Add (document capture listener while mounted). */
export function useEditTracker(): void {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement | null;
      if (!t?.closest) return;
      const b = t.closest("[data-edit]");
      if (b) editingId = (b.closest("tr") as HTMLElement | null)?.dataset.id || null;
      else if (t.closest("#act-add,[data-add]")) editingId = null;
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
}
