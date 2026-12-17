import { describe, it, expect, vi } from "vitest";
import {
  ACTIONS,
  CANCEL_REASONS,
  RETURN_REASONS,
  actionsFor,
  byId,
  label,
  saveNote,
  statusLabel,
  sumQty,
  type FlowApi,
} from "@/views/orders/shared/workflow";
import { db, type Order } from "@/core/data/shop";

const makeOrder = (over: Partial<Order> = {}): Order => ({ ...structuredClone(db.orders[0]), ...over });

/** A page API that records what the workflow asked it to do. */
const makeApi = (over: Partial<Record<keyof FlowApi, unknown>> = {}) => {
  const api = {
    done: vi.fn(),
    toast: vi.fn(),
    confirm: vi.fn(async () => true),
    form: vi.fn(async () => ({})),
    refresh: vi.fn(),
    ...over,
  };
  return api as unknown as FlowApi & { done: ReturnType<typeof vi.fn>; confirm: ReturnType<typeof vi.fn> };
};

describe("the order workflow", () => {
  it("offers the reasons a customer can cancel for", () => {
    expect(CANCEL_REASONS).toContain("Out of stock");
    expect(CANCEL_REASONS.length).toBeGreaterThan(4);
    expect(RETURN_REASONS.length).toBe(5);
  });

  it("counts the items of an order", () => {
    const o = db.orders[0];
    expect(sumQty(o)).toBe(o.items.reduce((s, l) => s + l.qty, 0));
  });

  it("labels a status", () => {
    expect(label("processing")).toBe("Processing");
    expect(statusLabel("new")).toBe("New");
  });

  it("offers Accept on a new order but not on a delivered one", () => {
    expect(actionsFor(makeOrder({ status: "new" })).map((a) => a.id)).toContain("accept");
    expect(actionsFor(makeOrder({ status: "delivered" })).map((a) => a.id)).not.toContain("accept");
  });

  it("offers the shipping steps in order", () => {
    const ids = actionsFor(makeOrder({ status: "processing", stage: "pack" })).map((a) => a.id);
    expect(ids).toContain("pack");
    expect(ids).not.toContain("ready");
  });

  it("finds an action by its id", () => {
    expect(byId("accept")?.label).toBe("Accept");
    expect(byId("does-not-exist")).toBeUndefined();
    expect(ACTIONS.length).toBeGreaterThan(10);
  });

  it("accepts an order and tells the page about it", async () => {
    const o = makeOrder({ status: "new" });
    const api = makeApi();
    await byId("accept")!.run(o, api);
    expect(o.status).toBe("processing");
    expect(api.done).toHaveBeenCalledWith(expect.stringContaining("accepted"));
  });

  it("leaves the order alone when the payment confirmation is declined", async () => {
    const o = makeOrder({ status: "pending", payment: { method: "upi", status: "pending", txnId: "" } });
    const api = makeApi({ confirm: vi.fn(async () => false) });
    await byId("markpaid")!.run(o, api);
    expect(o.payment.status).toBe("pending");
    expect(o.status).toBe("pending");
  });

  it("records the payment when the confirmation is accepted", async () => {
    const o = makeOrder({ status: "pending", payment: { method: "upi", status: "pending", txnId: "" } });
    const api = makeApi();
    await byId("markpaid")!.run(o, api);
    expect(o.payment.status).toBe("paid");
    expect(api.done).toHaveBeenCalled();
  });

  it("does nothing when the cancel dialog is dismissed", async () => {
    const o = makeOrder({ status: "new" });
    const api = makeApi({ form: vi.fn(async () => null) });
    await byId("cancel")!.run(o, api);
    expect(o.status).toBe("new");
    expect(o.cancel).toBeNull();
  });

  it("cancels the order with the chosen reason", async () => {
    const o = makeOrder({ status: "new" });
    const api = makeApi({ form: vi.fn(async () => ({ reason: "Out of stock", note: "" })) });
    await byId("cancel")!.run(o, api);
    expect(o.status).toBe("cancelled");
    expect(o.cancel?.reason).toBe("Out of stock");
  });

  it("keeps the internal note on the order", () => {
    const o = makeOrder();
    saveNote(o, "Call the customer before dispatch");
    expect(o.notes).toBe("Call the customer before dispatch");
  });
});
