import type { RouteKey } from "@/routes/all_routes";

export interface QuickLink { label: string; hint: string; tone: string; icon: string; routeKey: RouteKey }
export const quickJump: QuickLink[] = [
  { label: "Orders", hint: "All orders", tone: "tone-success", icon: "ti-shopping-cart", routeKey: "orders" },
  { label: "Products", hint: "Catalog", tone: "tone-warning", icon: "ti-package", routeKey: "products" },
  { label: "Transactions", hint: "Payments", tone: "tone-info", icon: "ti-credit-card", routeKey: "transactions" },
  { label: "Customers", hint: "Directory", tone: "tone-accent", icon: "ti-users", routeKey: "customers" },
];

export const createLinks: Omit<QuickLink, "hint">[] = [
  { label: "Product", tone: "tone-warning", icon: "ti-package", routeKey: "addProduct" },
  { label: "Order", tone: "tone-success", icon: "ti-shopping-cart", routeKey: "orders" },
  { label: "Customer", tone: "tone-accent", icon: "ti-users", routeKey: "customers" },
  { label: "Coupon", tone: "tone-pink", icon: "ti-ticket", routeKey: "coupons" },
];

export interface ProfileItem { label: string; hint: string; tone: string; icon: string; routeKey: RouteKey }
export const profileAccount: ProfileItem[] = [
  { label: "My profile", hint: "Personal details and photo", tone: "tone-gold", icon: "ti-user-circle", routeKey: "adminUsers" },
  { label: "Account settings", hint: "Store, currency and notifications", tone: "tone-sky", icon: "ti-settings", routeKey: "generalSettings" },
  { label: "Roles & access", hint: "Who can see and change what", tone: "tone-plum", icon: "ti-shield-lock", routeKey: "roles" },
  { label: "My activity", hint: "Recent actions on your account", tone: "tone-sage", icon: "ti-activity", routeKey: "activityLogs" },
];
export const profileHelp: ProfileItem[] = [
  { label: "Help centre", hint: "Guides and answers", tone: "tone-sage", icon: "ti-help-circle", routeKey: "faqs" },
  { label: "Contact support", hint: "Replies within a few hours", tone: "tone-plum", icon: "ti-headset", routeKey: "supportTickets" },
];

export interface NotificationItem {
  id: string;
  day: "Today" | "Earlier";
  unread: boolean;
  routeKey: RouteKey;
  /** Leading media: a product/avatar image, or a toned icon tile. */
  image?: string;
  round?: boolean;
  icon?: string;
  tone: string;
  badgeIcon?: string;
  title: string; // bold lead
  rest: string;
  desc?: string;
  quote?: string;
  stock?: { percent: number; text: string };
  stars?: boolean;
  meta: string;
  source?: string;
}

export const notifications: NotificationItem[] = [
  { id: "n1", day: "Today", unread: true, routeKey: "orderDetails", image: "products/serum-bottle.jpg", tone: "tone-success", badgeIcon: "ti-shopping-cart", title: "New order #ORD-1062", rest: " from Meera Iyer", desc: "Vitamin C Serum 30ml · ₹1,299 · Cash on delivery", meta: "18 min ago", source: "Website" },
  { id: "n2", day: "Today", unread: true, routeKey: "inventory", image: "products/weight-plate.jpg", tone: "tone-warning", badgeIcon: "ti-alert-triangle", title: "Low stock:", rest: " Adjustable Dumbbell Pair", stock: { percent: 60, text: "6 left · reorder at 10" }, meta: "1 h ago", source: "Main Store" },
  { id: "n3", day: "Today", unread: true, routeKey: "transactions", icon: "ti-credit-card", tone: "tone-success", title: "Payment received", rest: " ₹7,498", desc: "UPI · #ORD-1057 · Tanvi Kulkarni", meta: "2 h ago", source: "Razorpay" },
  { id: "n4", day: "Today", unread: true, routeKey: "productReviews", image: "avatar/avatar-04.jpg", round: true, tone: "tone-warning", badgeIcon: "ti-star", title: "Ananya Rao", rest: " rated Wireless Earbuds Pro ", stars: true, quote: "“Crisp, punchy sound and the battery easily lasts the week.”", meta: "3 h ago", source: "Product review" },
  { id: "n5", day: "Earlier", unread: false, routeKey: "returnedOrders", image: "products/laptop-backpack.jpg", tone: "tone-danger", badgeIcon: "ti-arrow-back-up", title: "Return requested", rest: " for #ORD-1031", desc: "Canvas Laptop Backpack · Reason: wrong colour", meta: "Yesterday, 6:40 pm" },
  { id: "n6", day: "Earlier", unread: false, routeKey: "shipmentTracking", icon: "ti-truck-delivery", tone: "tone-info", title: "Delivered", rest: " #ORD-1048 to Pune", desc: "Delhivery · signed for by Rohan Mehta", meta: "Yesterday, 2:15 pm" },
  { id: "n7", day: "Earlier", unread: false, routeKey: "payouts", icon: "ti-building-bank", tone: "tone-accent", title: "Payout settled", rest: " ₹1,24,560", desc: "Sent to HDFC Bank ••4821 · 186 orders", meta: "Mon, 10:00 am" },
];

/** Unread state for the topbar notifications: unread while seeded unread and not in `read` (bell badge + menu). */
export const isUnread = (n: NotificationItem, read: ReadonlySet<string>) => n.unread && !read.has(n.id);
export const unreadCountOf = (read: ReadonlySet<string>) => notifications.filter((n) => isUnread(n, read)).length;
