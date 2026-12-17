import { describe, it, expect, vi } from "vitest";
import {
  addTimeline,
  customer,
  db,
  getRevision,
  markPaid,
  newRefund,
  ordersOf,
  pad,
  setStatus,
  slug,
  subscribe,
  touch,
  zoneOfState,
  type Order,
} from "@/core/data/shop";

/** A detached copy of a seeded order, so a test never changes the shared store. */
const makeOrder = (over: Partial<Order> = {}): Order => ({ ...structuredClone(db.orders[0]), ...over });

describe("the shop store", () => {
  it("is seeded with orders, customers and partners", () => {
    expect(db.orders.length).toBeGreaterThan(0);
    expect(db.customers.length).toBeGreaterThan(0);
    expect(db.partners.length).toBeGreaterThan(0);
    expect(db.shipMethods.length).toBeGreaterThan(0);
  });

  it("pads the sequence numbers", () => {
    expect(pad(5)).toBe("00005");
    expect(pad(42, 3)).toBe("042");
  });

  it("slugifies a name", () => {
    expect(slug("Wireless Mouse & Keyboard")).toBe("wireless-mouse-and-keyboard");
  });

  it("finds a customer and the orders that belong to them", () => {
    const c = db.customers[0];
    expect(customer(c.id)).toBe(c);
    expect(customer("does-not-exist")).toBeUndefined();
    expect(ordersOf(c.id).every((o) => o.customerId === c.id)).toBe(true);
  });

  it("maps a state to the shipping zone that covers it", () => {
    expect(zoneOfState("Maharashtra").id).toBe("z-west");
    expect(zoneOfState("Tamil Nadu").id).toBe("z-south");
  });
});

describe("order helpers", () => {
  it("records an event on the timeline", () => {
    const o = makeOrder();
    const before = o.timeline.length;
    addTimeline(o, "processing", "Items packed", "Packing slip printed");
    expect(o.timeline.length).toBe(before + 1);
    expect(o.timeline.at(-1)?.label).toBe("Items packed");
  });

  it("moves an order to processing and opens the packing stage", () => {
    const o = makeOrder({ status: "new", stage: "" });
    setStatus(o, "processing", "Accepted by Admin");
    expect(o.status).toBe("processing");
    expect(o.stage).toBe("pack");
    expect(o.timeline.at(-1)?.note).toBe("Accepted by Admin");
  });

  it("records the delivery on the shipping state and the timeline", () => {
    const o = makeOrder({
      status: "shipped",
      payment: { method: "card", status: "paid", txnId: "" },
    });
    setStatus(o, "delivered");
    expect(o.status).toBe("delivered");
    expect(o.shipState).toBe("delivered");
    expect(o.deliveredAt).toBeTruthy();
    expect(o.timeline.at(-1)?.label).toBe("Delivered");
  });

  it("voids the invoice of a cancelled order", () => {
    const o = makeOrder({ status: "processing", payment: { method: "cod", status: "pending", txnId: "" } });
    setStatus(o, "cancelled", "Customer changed their mind");
    expect(o.status).toBe("cancelled");
    expect(o.payment.status).toBe("void");
  });

  it("records the payment of an order", () => {
    const o = makeOrder({ status: "pending", payment: { method: "upi", status: "pending", txnId: "" } });
    markPaid(o);
    expect(o.payment.status).toBe("paid");
    expect(o.payment.txnId).not.toBe("");
  });

  it("creates a refund and links it to the order", () => {
    const o = makeOrder({ status: "cancelled", payment: { method: "upi", status: "paid", txnId: "" } });
    const r = newRefund(o, { reason: "Damaged on arrival", status: "processed" });
    expect(r.orderId).toBe(o.id);
    expect(r.amount).toBe(o.total);
    expect(o.refundId).toBe(r.id);
    expect(db.refunds.some((x) => x.id === r.id)).toBe(true);
  });
});

describe("the change notification", () => {
  it("bumps the revision and wakes the subscribers", () => {
    const before = getRevision();
    const seen = vi.fn();
    const off = subscribe(seen);
    touch();
    off();
    expect(getRevision()).toBeGreaterThan(before);
    expect(seen).toHaveBeenCalled();
  });

  it("stops calling a subscriber once it unsubscribes", () => {
    const seen = vi.fn();
    const off = subscribe(seen);
    off();
    touch();
    expect(seen).not.toHaveBeenCalled();
  });
});
