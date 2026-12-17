/** Helpers shared by the six Payments & Finance pages (port of the top of M_shop_payments). */
import { all_routes } from "@/routes/all_routes";
import type { FieldOption } from "@/components/shop";
import { customer } from "@/core/data/shop";

export const DAY = 864e5;
export const recent = (iso: string | null | undefined, days = 30): boolean => !!iso && Date.now() - new Date(iso).getTime() < days * DAY;
export const cname = (id: string): string => customer(id)?.name || "Guest";
export const REASONS = ["Product not as described", "Defective or damaged", "Wrong item received", "Order cancelled", "Duplicate payment", "Changed my mind", "Goodwill gesture"];
export const REFUND_TO: Record<string, string> = { original: "Original payment method", wallet: "Store wallet", "store-credit": "Store credit" };
export const sum = <T,>(arr: T[], f: (x: T) => number): number => arr.reduce((s, x) => s + f(x), 0);
export const time = (iso: string): number => new Date(iso).getTime();
export const pairs = (a: readonly (readonly [string, string])[]): FieldOption[] => a.map((x) => [x[0], x[1]] as const);
export const orderHref = (id: string): string => `${all_routes.orderDetails}?id=${encodeURIComponent(id)}`;

