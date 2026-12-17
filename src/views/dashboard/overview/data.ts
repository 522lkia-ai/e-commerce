/** Static content of the Overview page, copied from the template's index.html (same text and numbers). */

export interface PulseDay {
  day: string;
  rev: number;
  ord: number;
  /** Shade level 0-4 as in the template markup (before the Revenue / Orders switch is used). */
  level: number;
  label: string;
  month?: string;
  best?: boolean;
  today?: boolean;
}

export const PULSE_DAYS: PulseDay[] = [
  { day: "Mon, 5 Oct", rev: 42320, ord: 15, level: 0, label: "5" },
  { day: "Tue, 6 Oct", rev: 47010, ord: 16, level: 1, label: "6" },
  { day: "Wed, 7 Oct", rev: 45720, ord: 16, level: 0, label: "7" },
  { day: "Thu, 8 Oct", rev: 44670, ord: 15, level: 0, label: "8" },
  { day: "Fri, 9 Oct", rev: 53610, ord: 18, level: 2, label: "9" },
  { day: "Sat, 10 Oct", rev: 62040, ord: 21, level: 3, label: "10" },
  { day: "Sun, 11 Oct", rev: 52570, ord: 18, level: 2, label: "11" },
  { day: "Mon, 12 Oct", rev: 42190, ord: 15, level: 0, label: "12" },
  { day: "Tue, 13 Oct", rev: 48550, ord: 17, level: 1, label: "13" },
  { day: "Wed, 14 Oct", rev: 49830, ord: 17, level: 1, label: "14" },
  { day: "Thu, 15 Oct", rev: 46390, ord: 16, level: 0, label: "15" },
  { day: "Fri, 16 Oct", rev: 53380, ord: 18, level: 2, label: "16" },
  { day: "Sat, 17 Oct", rev: 65430, ord: 23, level: 4, label: "17" },
  { day: "Sun, 18 Oct", rev: 57080, ord: 20, level: 3, label: "18" },
  { day: "Mon, 19 Oct", rev: 42750, ord: 15, level: 0, label: "19" },
  { day: "Tue, 20 Oct", rev: 48830, ord: 17, level: 1, label: "20" },
  { day: "Wed, 21 Oct", rev: 53520, ord: 18, level: 2, label: "21" },
  { day: "Thu, 22 Oct", rev: 49590, ord: 17, level: 1, label: "22" },
  { day: "Fri, 23 Oct", rev: 53210, ord: 18, level: 2, label: "23" },
  { day: "Sat, 24 Oct", rev: 66980, ord: 23, level: 4, label: "24" },
  { day: "Sun, 25 Oct", rev: 61980, ord: 21, level: 3, label: "25" },
  { day: "Mon, 26 Oct", rev: 44620, ord: 15, level: 0, label: "26" },
  { day: "Tue, 27 Oct", rev: 48450, ord: 17, level: 1, label: "27" },
  { day: "Wed, 28 Oct", rev: 55960, ord: 19, level: 3, label: "28" },
  { day: "Thu, 29 Oct", rev: 53830, ord: 19, level: 2, label: "29" },
  { day: "Fri, 30 Oct", rev: 62250, ord: 21, level: 3, label: "30" },
  { day: "Sat, 31 Oct", rev: 76980, ord: 27, level: 4, label: "31", best: true },
  { day: "Sun, 1 Nov", rev: 76000, ord: 26, level: 4, label: "1", month: "Nov" },
  { day: "Mon, 2 Nov", rev: 55020, ord: 19, level: 2, label: "2" },
  { day: "Tue, 3 Nov", rev: 55600, ord: 19, level: 3, label: "3" },
  { day: "Wed, 4 Nov", rev: 65350, ord: 23, level: 4, label: "4" },
  { day: "Thu, 5 Nov", rev: 66900, ord: 23, level: 4, label: "5" },
  { day: "Fri, 6 Nov", rev: 65300, ord: 23, level: 4, label: "6", today: true },
];

export const PULSE_FUTURE = ["7", "8"];

export interface Region {
  id: string;
  code: string;
  name: string;
  share: number;
  amount: string;
  tone: string;
}

export const REGIONS: Region[] = [
  { id: "356", code: "IN", name: "India", share: 34, amount: "₹23,263", tone: "gold" },
  { id: "840", code: "US", name: "United States", share: 18, amount: "₹12,316", tone: "sky" },
  { id: "784", code: "AE", name: "United Arab Emirates", share: 12, amount: "₹8,210", tone: "sage" },
  { id: "826", code: "GB", name: "United Kingdom", share: 10, amount: "₹6,842", tone: "plum" },
  { id: "036", code: "AU", name: "Australia", share: 8, amount: "₹5,474", tone: "clay" },
];

/** Countries tinted as "other regions" on the map (ISO 3166 numeric ids). */
export const OTHER_REGIONS = "124 276 682 458 250 528 392 702".split(" ");

export interface TopProduct {
  rank: number;
  tone: string;
  name: string;
  alt: string;
  img: string;
  price: string;
  cat: string;
  rating: string;
  trend: string;
  units: number;
  unitsBar: number;
  revenue: string;
  revenueBar: number;
}

export const TOP_PRODUCTS: TopProduct[] = [
  { rank: 1, tone: "gold", name: "Wireless Earbuds Pro", alt: "Wireless Earbuds Pro", img: "wireless-earbuds.jpg", price: "₹3,499", cat: "Audio", rating: "4.7", trend: "+18%", units: 214, unitsBar: 100, revenue: "₹7.49L", revenueBar: 34 },
  { rank: 2, tone: "sky", name: "Smart Watch Series 5", alt: "Smart Watch Series 5 with a sport band", img: "smart-watch.jpg", price: "₹12,999", cat: "Wearables", rating: "4.6", trend: "+11%", units: 168, unitsBar: 79, revenue: "₹21.8L", revenueBar: 100 },
  { rank: 3, tone: "clay", name: "Rattan Crossbody Bag", alt: "Two round rattan crossbody bags", img: "rattan-bag.jpg", price: "₹2,450", cat: "Bags", rating: "4.5", trend: "+4%", units: 131, unitsBar: 61, revenue: "₹3.21L", revenueBar: 15 },
  { rank: 4, tone: "sage", name: "Pour-over Coffee Set", alt: "Pour-over coffee dripper over a glass carafe", img: "pour-over-coffee.jpg", price: "₹3,150", cat: "Kitchen", rating: "4.9", trend: "+22%", units: 58, unitsBar: 27, revenue: "₹1.83L", revenueBar: 8 },
  { rank: 5, tone: "plum", name: "Mechanical Keyboard TKL", alt: "Mechanical keyboard with blue backlight", img: "backlit-keyboard.jpg", price: "₹5,600", cat: "Accessories", rating: "4.8", trend: "+9%", units: 52, unitsBar: 24, revenue: "₹2.91L", revenueBar: 13 },
];

export const FULFILMENT = [
  { tone: "gold", icon: "ti-receipt text-amber-600", label: "Orders received", value: "1,268", bar: 100 },
  { tone: "plum", icon: "ti-refresh text-purple-600", label: "Processing", value: "983", bar: 78 },
  { tone: "sky", icon: "ti-package text-sky-700", label: "Packed", value: "720", bar: 57 },
  { tone: "gold", icon: "ti-truck text-amber-600", label: "Shipped", value: "604", bar: 48 },
  { tone: "sage", icon: "ti-circle-check text-emerald-700", label: "Delivered", value: "512", bar: 40 },
];

export const SHIPMENTS = [
  { tone: "sage", icon: "ti-truck-delivery text-emerald-700", id: "#SHP-48213", chip: "chip-up", status: "Out for delivery", ago: "2m ago" },
  { tone: "sky", icon: "ti-truck text-sky-700", id: "#SHP-48207", chip: "chip-sky", status: "In transit", ago: "14m ago" },
  { tone: "gold", icon: "ti-package text-amber-600", id: "#SHP-48199", chip: "chip-gold", status: "Label created", ago: "32m ago" },
  { tone: "clay", icon: "ti-alert-triangle text-orange-700", id: "#SHP-48188", chip: "chip-down", status: "Delayed", ago: "1h ago" },
];

export const SALES_BARS = [
  { h: 35, cls: "bg-amber-300/50" },
  { h: 52, cls: "bg-amber-300/50" },
  { h: 44, cls: "bg-amber-300/60" },
  { h: 63, cls: "bg-amber-300/70" },
  { h: 58, cls: "bg-amber-300/80" },
  { h: 78, cls: "bg-amber-400/80" },
  { h: 100, cls: "bg-gradient-to-t from-amber-500 to-amber-300" },
];

export const FUNNEL = [
  { label: "Store visits", value: "39,620 · 100%", bar: 100, cls: "from-amber-500 to-amber-300" },
  { label: "Product views", value: "24,180 · 61%", bar: 80, cls: "from-amber-500/85 to-amber-300/85" },
  { label: "Added to cart", value: "6,940 · 17.5%", bar: 58, cls: "from-amber-500/70 to-amber-300/70" },
  { label: "Checkout started", value: "2,310 · 5.8%", bar: 38, cls: "from-emerald-600/70 to-emerald-400/70" },
  { label: "Orders placed", value: "1,268 · 3.2%", bar: 24, cls: "from-emerald-700 to-emerald-500" },
];

export const SEGMENT_BARS = [
  { v: 6, cls: "bg-amber-500" },
  { v: 32, cls: "bg-emerald-600" },
  { v: 51, cls: "bg-sky-600" },
  { v: 11, cls: "bg-orange-600" },
];

export const SEGMENTS = [
  { tone: "gold", icon: "ti-crown", name: "VIP", note: "Avg. lifetime value ₹2.1L", count: "312", share: "6%" },
  { tone: "sage", icon: "ti-heart", name: "Loyal", note: "4+ orders in 90 days", count: "1,840", share: "32%" },
  { tone: "sky", icon: "ti-user-plus", name: "New", note: "First order this quarter", count: "2,960", share: "51%" },
  { tone: "clay", icon: "ti-user-exclamation", name: "At risk", note: "No order in 120+ days", count: "640", share: "11%" },
];

export const CAMPAIGNS = [
  { tone: "gold", icon: "ti-speakerphone", name: "Diwali Mega Sale", note: "Site-wide · ends in 3 days", chip: "chip-up", status: "Live", stats: [["Revenue", "₹4.8L", ""], ["Orders", "1,142", ""], ["ROI", "6.2×", "text-emerald-600"]], bar: 72 },
  { tone: "sage", icon: "ti-mail", name: "Back-in-stock emails", note: "Automated · 18,400 sent", chip: "chip-up", status: "Live", stats: [["Revenue", "₹1.6L", ""], ["Open rate", "41%", ""], ["ROI", "8.9×", "text-emerald-600"]], bar: 35 },
  { tone: "plum", icon: "ti-brand-instagram", name: "Instagram Reels ads", note: "Social · paused yesterday", chip: "chip-muted", status: "Paused", stats: [["Revenue", "₹92k", ""], ["Clicks", "12.4k", ""], ["ROI", "2.1×", "text-amber-600"]], bar: 88 },
];

export const TOP_CUSTOMERS = [
  { tone: "gold", rank: 1, rankCls: "bg-amber-500 text-white", avatar: "avatar-05.jpg", name: "Vikram Singh", note: "Mumbai · 18 orders", spend: "₹92,400", chip: "chip-gold", badge: "VIP" },
  { tone: "sky", rank: 2, rankCls: "bg-stone-400 text-white", avatar: "avatar-02.jpg", name: "Meera Iyer", note: "Chennai · 14 orders", spend: "₹78,150", chip: "chip-gold", badge: "VIP" },
  { tone: "clay", rank: 3, rankCls: "bg-orange-700/70 text-white", avatar: "avatar-04.jpg", name: "Ananya Rao", note: "Bengaluru · 11 orders", spend: "₹61,020", chip: "chip-up", badge: "Loyal" },
  { tone: "sage", rank: 4, rankCls: "bg-stone-300 text-stone-700", avatar: "avatar-03.jpg", name: "Rohan Mehta", note: "Pune · 9 orders", spend: "₹48,760", chip: "chip-up", badge: "Loyal" },
  { tone: "plum", rank: 5, rankCls: "bg-stone-300 text-stone-700", avatar: "avatar-06.jpg", name: "Kavya Nair", note: "Kochi · 8 orders", spend: "₹41,300", chip: "chip-up", badge: "Loyal" },
];

export const STOCK_MOVES = [
  { tone: "sage", icon: "ti-package-import", strong: "+120", text: " USB-C Cable received", note: "PO-3391 · 09:10" },
  { tone: "clay", icon: "ti-package-export", strong: "−42", text: " Wireless Earbuds Pro shipped", note: "Online orders · 10:05" },
  { tone: "sky", icon: "ti-arrows-exchange", strong: "30", text: " Yoga Mats moved to Mall Outlet", note: "Transfer TR-118 · 11:20" },
  { tone: "gold", icon: "ti-adjustments", strong: "−3", text: " Desk Lamp written off (damaged)", note: "Adjustment · 12:40" },
  { tone: "sage", icon: "ti-package-import", strong: "+60", text: " Smart Watch Straps received", note: "PO-3394 · 13:15" },
];

export const EXPIRING = [
  { tone: "clay", icon: "ti-milk", name: "Almond Milk 1L", note: "24 units · batch AM-0412", chip: "chip-down", days: "3 days" },
  { tone: "clay", icon: "ti-leaf", name: "Organic Green Tea", note: "48 units · batch GT-2207", chip: "chip-down", days: "6 days" },
  { tone: "gold", icon: "ti-droplet", name: "Vitamin C Serum", note: "30 units · batch VC-0931", chip: "chip-gold", days: "12 days" },
  { tone: "gold", icon: "ti-cookie", name: "Protein Bar Pack", note: "120 units · batch PB-1180", chip: "chip-gold", days: "18 days" },
];

export const ABANDONED = [
  { avatar: "avatar-03.jpg", name: "Rohan Mehta", amount: "₹18,500", note: "4K Action Camera · 25m ago" },
  { avatar: "avatar-06.jpg", name: "Kavya Nair", amount: "₹5,600", note: "Keyboard TKL + 1 · 1h ago" },
  { avatar: "avatar-04.jpg", name: "Ananya Rao", amount: "₹3,150", note: "Pour-over Coffee Set · 2h ago" },
];

export const LOADER_MESSAGES = ["Opening your store…", "Syncing today's orders…", "Counting this month's sales…", "Packing your dashboard…"];

/** Live POS canvas fixtures. The template reads the catalog and shop stores; these defaults come from pos-scene.js. */
export const POS_PRODUCTS = [
  { name: "Wireless Earbuds Pro", price: 3499, sold: 214, image: "products/wireless-earbuds.jpg" },
  { name: "USB-C Fast Charging Cable", price: 449, sold: 342, image: "products/usb-c-cable.jpg" },
  { name: "Smart Watch Series 5", price: 12999, sold: 168, image: "products/smart-watch.jpg" },
  { name: "Rattan Crossbody Bag", price: 2450, sold: 131, image: "products/rattan-bag.jpg" },
  { name: "Mechanical Keyboard TKL", price: 5600, sold: 52, image: "products/backlit-keyboard.jpg" },
  { name: "Silicone Watch Strap", price: 599, sold: 190, image: "products/watch-strap.jpg" },
];

export const POS_CUSTOMERS = [
  { name: "Priya Nair", points: 1240, avatar: "avatar/avatar-06.jpg" },
  { name: "Arjun Mehta", points: 560, avatar: "avatar/avatar-03.jpg" },
  { name: "Sneha Rao", points: 2100, avatar: "avatar/avatar-04.jpg" },
  { name: "Rahul Verma", points: 320, avatar: "avatar/avatar-05.jpg" },
  { name: "Ananya Iyer", points: 880, avatar: "avatar/avatar-02.jpg" },
];
