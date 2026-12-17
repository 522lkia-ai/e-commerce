/** Static fixtures in the shape the source HTML/JS shows (the original page has these inline; it reads no store data). */
import type { BadgeTone } from "@/components/ui/Badge";
import type { PosCustomer, PosOrder, PosProduct } from "./posScene";

export type RangeKey = "daily" | "weekly" | "monthly" | "yearly";

export const RANGES: Record<RangeKey, { labels: string[]; revenue: number[] }> = {
  daily: {
    labels: ["24 Oct", "25 Oct", "26 Oct", "27 Oct", "28 Oct", "29 Oct", "30 Oct", "31 Oct", "01 Nov", "02 Nov", "03 Nov", "04 Nov", "05 Nov", "06 Nov"],
    revenue: [42100, 38900, 45200, 51800, 47300, 39600, 58200, 61400, 48900, 52700, 56100, 49800, 54300, 58900],
  },
  weekly: {
    labels: ["Wk 32", "Wk 33", "Wk 34", "Wk 35", "Wk 36", "Wk 37", "Wk 38", "Wk 39", "Wk 40", "Wk 41", "Wk 42", "Wk 43"],
    revenue: [248000, 262000, 255000, 281000, 274000, 296000, 289000, 305000, 298000, 321000, 334000, 352000],
  },
  monthly: {
    labels: ["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"],
    revenue: [820000, 870000, 910000, 965000, 1020000, 990000, 1080000, 1130000, 1095000, 1190000, 1240000, 1285640],
  },
  yearly: {
    labels: ["2022", "2023", "2024", "2025", "2026"],
    revenue: [8420000, 10310000, 12640000, 14980000, 17620000],
  },
};
export const RANGE_BUTTONS: { key: RangeKey; label: string }[] = [
  { key: "daily", label: "Daily" },
  { key: "weekly", label: "Weekly" },
  { key: "monthly", label: "Monthly" },
  { key: "yearly", label: "Yearly" },
];
export const PROFIT_SHARE = 0.31;

export const ORDER_STATUS = [
  { label: "Completed", value: 2812, color: "#10B981", dot: "bg-emerald-500", pct: "73.2%" },
  { label: "Processing", value: 540, color: "#6366F1", dot: "bg-indigo-500", pct: "14.1%" },
  { label: "Pending", value: 126, color: "#F59E0B", dot: "bg-amber-500", pct: "3.3%" },
  { label: "Cancelled", value: 364, color: "#F43F5E", dot: "bg-rose-500", pct: "9.5%" },
];

export const PAYMENTS = [
  { label: "UPI", value: 42, color: "#6366F1", dot: "bg-indigo-500" },
  { label: "Card", value: 24, color: "#22D3EE", dot: "bg-cyan-400" },
  { label: "Cash", value: 14, color: "#10B981", dot: "bg-emerald-500" },
  { label: "Net Banking", value: 10, color: "#F59E0B", dot: "bg-amber-500" },
  { label: "Wallet", value: 10, color: "#8B5CF6", dot: "bg-violet-500" },
];

export const STORE_TARGETS = {
  labels: ["Downtown", "Mall Outlet", "Airport", "Online"],
  target: [400, 380, 320, 480],
  actual: [412, 356, 298, 521],
};
export const HOURS = {
  labels: ["9a", "10a", "11a", "12p", "1p", "2p", "3p", "4p", "5p", "6p", "7p", "8p", "9p"],
  sales: [18, 26, 34, 52, 44, 31, 29, 38, 47, 66, 58, 40, 22],
};

export type ProductGroup = "best" | "trending" | "new" | "low" | "viewed";
export const PRODUCT_TABS: { key: ProductGroup; label: string }[] = [
  { key: "best", label: "Best-selling" },
  { key: "trending", label: "Trending" },
  { key: "new", label: "Recently added" },
  { key: "low", label: "Low stock" },
  { key: "viewed", label: "Most viewed" },
];

export interface ShowcaseProduct {
  image: string;
  alt: string;
  art: string;
  badge: string;
  badgeTone: BadgeTone;
  category: string;
  sku: string;
  rating: string;
  name: string;
  price: string;
  /** Sparkline points, or a "Just listed" note when absent. */
  spark?: { points: string; color: string };
  stock: string;
  stockTone: string;
  sold: string;
  trend: string;
  groups: ProductGroup[];
}

export const SHOWCASE: ShowcaseProduct[] = [
  { image: "wireless-earbuds.jpg", alt: "Wireless Earbuds Pro in their charging case", art: "from-indigo-500/30 via-violet-500/15 to-cyan-400/25", badge: "Best seller", badgeTone: "success", category: "Audio", sku: "AUD-EP-204", rating: "★★★★☆ 4.7", name: "Wireless Earbuds Pro", price: "₹3,499", spark: { points: "0,16 12,12 24,14 36,8 48,9 60,3", color: "#10B981" }, stock: "84", stockTone: "text-ink", sold: "214", trend: "+18%", groups: ["best", "trending", "viewed"] },
  { image: "smart-watch.jpg", alt: "Smart Watch Series 5 with a sport band", art: "from-cyan-400/30 via-blue-500/15 to-indigo-500/20", badge: "Trending", badgeTone: "info", category: "Wearables", sku: "WCH-S5-118", rating: "★★★★☆ 4.6", name: "Smart Watch Series 5", price: "₹12,999", spark: { points: "0,15 12,13 24,15 36,9 48,10 60,4", color: "#10B981" }, stock: "36", stockTone: "text-ink", sold: "168", trend: "+11%", groups: ["best", "trending", "viewed"] },
  { image: "action-camera.jpg", alt: "4K Action Camera on a desk", art: "from-amber-400/30 via-orange-500/15 to-rose-500/20", badge: "Low stock", badgeTone: "danger", category: "Cameras", sku: "CAM-4K-092", rating: "★★★★☆ 4.4", name: "4K Action Camera", price: "₹18,500", spark: { points: "0,10 12,12 24,9 36,11 48,8 60,10", color: "#F59E0B" }, stock: "12", stockTone: "text-danger", sold: "41", trend: "+6%", groups: ["low"] },
  { image: "backlit-keyboard.jpg", alt: "Backlit mechanical keyboard", art: "from-emerald-500/30 via-teal-500/15 to-cyan-400/20", badge: "Low stock", badgeTone: "danger", category: "Accessories", sku: "KB-TKL-011", rating: "★★★★★ 4.8", name: "Mechanical Keyboard TKL", price: "₹5,600", spark: { points: "0,17 12,14 24,12 36,10 48,6 60,3", color: "#10B981" }, stock: "9", stockTone: "text-danger", sold: "97", trend: "+14%", groups: ["low", "trending", "viewed"] },
  { image: "laptop-bag.jpg", alt: "Black padded laptop bag", art: "from-rose-500/25 via-pink-500/15 to-violet-500/20", badge: "Best seller", badgeTone: "success", category: "Bags", sku: "BAG-LTH-37", rating: "★★★★☆ 4.5", name: "Leather Laptop Bag", price: "₹2,450", spark: { points: "0,12 12,11 24,13 36,10 48,11 60,8", color: "#10B981" }, stock: "58", stockTone: "text-ink", sold: "131", trend: "+4%", groups: ["best"] },
  { image: "yoga-mat.jpg", alt: "Rolled turquoise yoga mat", art: "from-lime-400/30 via-green-500/15 to-emerald-500/20", badge: "Low stock", badgeTone: "warning", category: "Fitness", sku: "FIT-YM-206", rating: "★★★★☆ 4.6", name: "Yoga Mat & Bottle", price: "₹2,940", spark: { points: "0,14 12,12 24,13 36,9 48,8 60,5", color: "#10B981" }, stock: "4", stockTone: "text-warning", sold: "73", trend: "+9%", groups: ["low", "new"] },
  { image: "desk-lamp.jpg", alt: "White LED desk lamp", art: "from-yellow-300/35 via-amber-400/15 to-orange-400/20", badge: "New", badgeTone: "info", category: "Home", sku: "HOM-DL-043", rating: "★★★★☆ 4.3", name: "Desk Lamp LED", price: "₹1,780", stock: "120", stockTone: "text-ink", sold: "0", trend: "—", groups: ["new", "viewed"] },
  { image: "pour-over-coffee.jpg", alt: "Pour-over coffee dripper and carafe", art: "from-stone-400/30 via-amber-700/15 to-slate-500/20", badge: "New", badgeTone: "info", category: "Kitchen", sku: "KIT-PO-019", rating: "★★★★★ 4.9", name: "Pour-over Coffee Set", price: "₹3,150", spark: { points: "0,18 12,15 24,12 36,11 48,6 60,2", color: "#10B981" }, stock: "27", stockTone: "text-ink", sold: "58", trend: "+22%", groups: ["new", "trending", "viewed"] },
];

export interface RecentOrder {
  id: string;
  customer: string;
  avatar: string;
  productImage: string;
  product: string;
  amount: string;
  status: string;
  tone: BadgeTone;
  payment: string;
  date: string;
  items: string;
}

export const RECENT_ORDERS: RecentOrder[] = [
  { id: "#ORD-2458", customer: "Aarav Sharma", avatar: "avatar-01.jpg", productImage: "wireless-earbuds.jpg", product: "Wireless Earbuds Pro +1", amount: "₹4,820", status: "Delivered", tone: "success", payment: "UPI", date: "06 Nov 2026, 10:42", items: "Wireless Earbuds Pro + 1 more" },
  { id: "#ORD-2457", customer: "Meera Iyer", avatar: "avatar-02.jpg", productImage: "smart-watch.jpg", product: "Smart Watch Series 5", amount: "₹12,999", status: "Processing", tone: "info", payment: "Card", date: "06 Nov 2026, 09:15", items: "Smart Watch Series 5" },
  { id: "#ORD-2456", customer: "Rohan Mehta", avatar: "avatar-03.jpg", productImage: "laptop-bag.jpg", product: "Leather Laptop Bag", amount: "₹2,450", status: "Pending", tone: "warning", payment: "Cash", date: "05 Nov 2026, 18:40", items: "Leather Laptop Bag" },
  { id: "#ORD-2455", customer: "Ananya Rao", avatar: "avatar-04.jpg", productImage: "bluetooth-speaker.jpg", product: "Bluetooth Speaker +1", amount: "₹3,199", status: "Shipped", tone: "info", payment: "UPI", date: "05 Nov 2026, 14:05", items: "Bluetooth Speaker + 1 more" },
  { id: "#ORD-2454", customer: "Vikram Singh", avatar: "avatar-05.jpg", productImage: "action-camera.jpg", product: "4K Action Camera", amount: "₹18,500", status: "Delivered", tone: "success", payment: "Card", date: "04 Nov 2026, 11:20", items: "4K Action Camera" },
];

export const INITIAL_FEED: FeedEvent[] = [
  { icon: "ti-shopping-bag", tone: "bg-emerald-500/15 text-emerald-500", before: "New online order ", bold: "#ORD-2458", after: " · ₹4,820", when: "2 min ago" },
  { icon: "ti-cash", tone: "bg-indigo-500/15 text-indigo-500", before: "POS cash sale on ", bold: "Register 1", after: " · ₹1,240", when: "8 min ago" },
  { icon: "ti-package", tone: "bg-amber-500/15 text-amber-500", before: "Stock received: ", bold: "120 units", after: " of USB-C Cable", when: "1 hour ago" },
  { icon: "ti-user-circle", tone: "bg-violet-500/15 text-violet-400", before: "New customer ", bold: "Rahul Verma", after: " joined loyalty", when: "2 hours ago" },
];

export interface FeedEvent {
  icon: string;
  tone: string;
  before: string;
  bold: string;
  after: string;
  when?: string;
  sale?: boolean;
}

export const FEED: FeedEvent[] = [
  { icon: "ti-shopping-bag", tone: "bg-emerald-500/15 text-emerald-500", before: "New online order ", bold: "#ORD-2459", after: " · ₹3,240", sale: true },
  { icon: "ti-cash", tone: "bg-indigo-500/15 text-indigo-500", before: "POS cash sale on ", bold: "Register 2", after: " · ₹860", sale: true },
  { icon: "ti-package", tone: "bg-amber-500/15 text-amber-500", before: "Stock received: ", bold: "40 units", after: " of Desk Lamp LED", sale: false },
  { icon: "ti-user-circle", tone: "bg-violet-500/15 text-violet-400", before: "New customer ", bold: "Rahul Verma", after: " joined loyalty", sale: false },
  { icon: "ti-arrow-back-up", tone: "bg-rose-500/15 text-rose-500", before: "Refund approved for ", bold: "#ORD-2447", after: "", sale: false },
  { icon: "ti-credit-card", tone: "bg-cyan-500/15 text-cyan-500", before: "Card payment captured · ", bold: "#ORD-2460", after: "", sale: true },
];

export const HERO_BARS = [
  { label: "Orders", today: 92, yesterday: 85, now: "186", prev: "vs 172" },
  { label: "Avg. order", today: 88, yesterday: 84, now: "₹3,345", prev: "vs ₹3,212" },
  { label: "Conversion", today: 61, yesterday: 55, now: "4.85%", prev: "vs 4.41%" },
];

/** Fixtures for the live checkout canvas (the source reads the catalog and shop stores; none exist here). */
export const POS_PRODUCTS: PosProduct[] = [
  { id: "p1", name: "Wireless Earbuds Pro", price: 3499, sold: 214, image: "wireless-earbuds.jpg", sku: "AUD-EP-204", stock: 84, reorder: 20 },
  { id: "p2", name: "Smart Watch Series 5", price: 12999, sold: 168, image: "smart-watch.jpg", sku: "WCH-S5-118", stock: 36, reorder: 15 },
  { id: "p3", name: "USB-C Fast Charging Cable", price: 449, sold: 342, image: "usb-c-cable.jpg", sku: "CAB-UC-310", stock: 220, reorder: 40 },
  { id: "p4", name: "Mechanical Keyboard TKL", price: 5600, sold: 97, image: "backlit-keyboard.jpg", sku: "KB-TKL-011", stock: 9, reorder: 12 },
  { id: "p5", name: "Leather Laptop Bag", price: 2450, sold: 131, image: "laptop-bag.jpg", sku: "BAG-LTH-37", stock: 58, reorder: 15 },
  { id: "p6", name: "Silicone Watch Strap", price: 599, sold: 190, image: "watch-strap.jpg", sku: "WCH-ST-027", stock: 140, reorder: 30 },
  { id: "p7", name: "Pour-over Coffee Set", price: 3150, sold: 58, image: "pour-over-coffee.jpg", sku: "KIT-PO-019", stock: 27, reorder: 10 },
  { id: "p8", name: "Desk Lamp LED", price: 1780, sold: 74, image: "desk-lamp.jpg", sku: "HOM-DL-043", stock: 120, reorder: 20 },
  { id: "p9", name: "Bluetooth Speaker", price: 1599, sold: 120, image: "bluetooth-speaker.jpg", sku: "AUD-BS-088", stock: 64, reorder: 15 },
];
export const POS_CUSTOMERS: PosCustomer[] = [
  { name: "Vikram Singh", points: 1860, avatar: "avatar-05.jpg" },
  { name: "Meera Iyer", points: 1520, avatar: "avatar-02.jpg" },
  { name: "Ananya Rao", points: 880, avatar: "avatar-04.jpg" },
  { name: "Aarav Sharma", points: 640, avatar: "avatar-01.jpg" },
  { name: "Rohan Mehta", points: 320, avatar: "avatar-03.jpg" },
];
export const POS_ORDERS: PosOrder[] = [
  { id: "#2458", name: "Aarav Sharma", avatar: "avatar-01.jpg", items: 2, total: 4820, method: "UPI", channel: "Website", minutesAgo: 2 },
  { id: "#2457", name: "Meera Iyer", avatar: "avatar-02.jpg", items: 1, total: 12999, method: "Card", channel: "Mobile app", minutesAgo: 24 },
  { id: "#2455", name: "Ananya Rao", avatar: "avatar-04.jpg", items: 2, total: 3199, method: "UPI", channel: "POS counter", minutesAgo: 51 },
  { id: "#2454", name: "Vikram Singh", avatar: "avatar-05.jpg", items: 1, total: 18500, method: "Card", channel: "POS counter", minutesAgo: 96 },
];
