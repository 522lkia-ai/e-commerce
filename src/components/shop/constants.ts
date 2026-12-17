/** Shared constants for the shop modules (ported from shop/common.js). */

/** Timeline icon per order event status. */
export const ORDER_ICONS: Record<string, string> = {
  new: "ti-shopping-cart-plus", payment: "ti-credit-card", pending: "ti-clock", processing: "ti-box", shipped: "ti-truck-delivery", delivered: "ti-circle-check", cancelled: "ti-circle-x", returned: "ti-arrow-back-up",
};
/** Timeline icon per shipment tracking status. */
export const TRACK_ICONS: Record<string, string> = {
  picked: "ti-package", "in-transit": "ti-truck", "out-for-delivery": "ti-motorbike", delivered: "ti-circle-check", exception: "ti-alert-triangle", returned: "ti-arrow-back-up",
};

export type ChipKind = "order" | "pay" | "txn" | "refund" | "invoice" | "ship" | "state";

/** kind -> key -> [chip class, label] */
export const CHIPS: Record<ChipKind, Record<string, [cls: string, label: string]>> = {
  order: { new: ["chip-sky", "New"], pending: ["chip-gold", "Pending"], processing: ["chip-plum", "Processing"], shipped: ["chip-sky", "Shipped"], delivered: ["chip-up", "Delivered"], cancelled: ["chip-muted", "Cancelled"], returned: ["chip-down", "Returned"] },
  pay: { paid: ["chip-up", "Paid"], pending: ["chip-gold", "Pending"], failed: ["chip-down", "Failed"], refunded: ["chip-muted", "Refunded"], void: ["chip-muted", "Void"], partial: ["chip-sky", "Partial"] },
  txn: { success: ["chip-up", "Success"], pending: ["chip-gold", "Pending"], failed: ["chip-down", "Failed"], refunded: ["chip-muted", "Refunded"] },
  refund: { requested: ["chip-gold", "Requested"], approved: ["chip-sky", "Approved"], processed: ["chip-up", "Refunded"], rejected: ["chip-down", "Rejected"] },
  invoice: { paid: ["chip-up", "Paid"], unpaid: ["chip-gold", "Unpaid"], overdue: ["chip-down", "Overdue"], void: ["chip-muted", "Void"], credited: ["chip-sky", "Credit note"] },
  ship: { picked: ["chip-sky", "Picked up"], "in-transit": ["chip-sky", "In transit"], "out-for-delivery": ["chip-plum", "Out for delivery"], delivered: ["chip-up", "Delivered"], delayed: ["chip-down", "Delayed"], exception: ["chip-down", "Exception"], returned: ["chip-down", "Returned"] },
  state: { active: ["chip-up", "Active"], inactive: ["chip-muted", "Inactive"], blocked: ["chip-down", "Blocked"], draft: ["chip-gold", "Draft"], scheduled: ["chip-sky", "Scheduled"], live: ["chip-up", "Live"], ended: ["chip-muted", "Ended"], expired: ["chip-muted", "Expired"], paused: ["chip-gold", "Paused"], sent: ["chip-up", "Sent"], pending: ["chip-gold", "Pending"], suspended: ["chip-down", "Suspended"], redeemed: ["chip-sky", "Redeemed"], published: ["chip-up", "Published"], hidden: ["chip-muted", "Hidden"], processing: ["chip-plum", "Processing"], paid: ["chip-up", "Paid"], failed: ["chip-down", "Failed"], completed: ["chip-up", "Completed"] },
};

/** Display label for a status key ("in-transit" -> "In transit"); unknown keys come back unchanged. */
export function chipLabel(kind: ChipKind, key: string): string {
  return CHIPS[kind]?.[key]?.[1] ?? String(key);
}
