/** Small helpers shared by the five Customers pages (port of the helpers at the top of M_shop_customers). */
import { customerStats, db, group, type Customer, type CustomerStats, type Group } from "@/core/data/shop";

export const DAY = 864e5;

export type CustRow = Customer & { st: CustomerStats };
export type GroupRow = Group & { members: number; spend: number };

/** Customers with their order stats attached (read from the live store on every call). */
export const custRows = (): CustRow[] => db.customers.map((c) => ({ ...c, st: customerStats(c.id) }));
export const isNew = (c: Pick<Customer, "joinedAt">): boolean => Date.now() - new Date(c.joinedAt).getTime() < 30 * DAY;

export const hasGroups = (c: Pick<Customer, "groups">): boolean => (c.groups || []).some((g) => !!group(g));

export const SOURCES = ["Website", "Walk-in", "Instagram", "Referral", "Google Ads", "Mobile app"];

export const str = (v: unknown): string => (v == null ? "" : String(v));
