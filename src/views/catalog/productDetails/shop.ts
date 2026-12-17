/* Read-only view of the shop data (orders, customers, wishlists) that Product Details reads. */
import { db } from "@/core/data/shop";

export interface ShopLine { productId: string; qty: number; price: number; name?: string }
export interface ShopOrder {
  id: string;
  customerId: string;
  channel: string;
  status: string;
  createdAt: string;
  items: ShopLine[];
}
export interface ShopCustomer { id: string; name: string; city?: string; avatar?: string; wishlist?: string[] }
export interface ShopData { orders: ShopOrder[]; customers: ShopCustomer[] }

/** The live shop store (seeded on first use), read as the shapes Product Details needs. */
export function loadShop(): ShopData {
  return { orders: db.orders as unknown as ShopOrder[], customers: db.customers as unknown as ShopCustomer[] };
}
