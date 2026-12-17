import { SettingsPage, type SettingsConfig } from "@/components/engine";

const cfg: SettingsConfig = {
  group: "store", current: "storeSettings", key: "store-settings", title: "Store Settings", icon: "ti-adjustments",
  desc: "Regional formats, order and stock rules, checkout behaviour and maintenance mode.",
  sections: [
    {
      title: "Regional", desc: "Currency and formatting across the store.", icon: "ti-world", tone: "gold",
      fields: [
        { name: "currency", label: "Currency", type: "select", options: [["INR", "Indian Rupee (₹)"], ["USD", "US Dollar ($)"], ["EUR", "Euro (€)"], ["GBP", "Pound (£)"], ["AED", "UAE Dirham"]], default: "INR" },
        { name: "timezone", label: "Timezone", type: "select", options: ["Asia/Kolkata (IST)", "Asia/Dubai (GST)", "Europe/London (GMT)", "America/New_York (EST)", "Asia/Singapore (SGT)"], default: "Asia/Kolkata (IST)" },
        { name: "dateFormat", label: "Date format", type: "select", options: ["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"], default: "DD/MM/YYYY" },
        { name: "weight", label: "Weight unit", type: "select", options: ["kg", "g", "lb"], default: "kg" },
      ],
    },
    {
      title: "Orders", desc: "How new orders are numbered and handled.", icon: "ti-shopping-cart", tone: "sage",
      fields: [
        { name: "orderPrefix", label: "Order number prefix", default: "ORD-", max: 8, required: true },
        { name: "minOrder", label: "Minimum order value", type: "money", default: 199, min: 0 },
        { name: "autoCancel", label: "Auto-cancel unpaid orders after (hours)", type: "number", default: 24, min: 1, max: 168, required: true },
        { name: "autoConfirm", label: "Auto-confirm paid orders", type: "switch", hint: "Moves paid orders straight to processing.", default: true },
      ],
    },
    {
      title: "Inventory", desc: "Stock tracking and storefront availability.", icon: "ti-building-warehouse", tone: "sky",
      fields: [
        { name: "lowStock", label: "Low stock threshold", type: "number", default: 10, min: 0, max: 1000, required: true },
        { name: "trackStock", label: "Track inventory", type: "switch", hint: "Reduce stock when orders are placed.", default: true },
        { name: "backorders", label: "Allow backorders", type: "switch", hint: "Let customers buy items that are out of stock.", default: false },
        { name: "hideOut", label: "Hide out-of-stock products", type: "switch", hint: "Remove them from category listings.", default: false },
      ],
    },
    {
      title: "Checkout", desc: "What shoppers see at the final step.", icon: "ti-credit-card", tone: "clay",
      fields: [
        { name: "guest", label: "Guest checkout", type: "switch", hint: "No account required to buy.", default: true },
        { name: "phoneReq", label: "Require phone number", type: "switch", hint: "Needed by most delivery partners.", default: true },
        { name: "cod", label: "Cash on delivery", type: "switch", hint: "Offer COD where the pincode supports it.", default: true },
        { name: "couponField", label: "Show coupon field", type: "switch", hint: "Promo code box on the cart and checkout.", default: true },
      ],
    },
    {
      title: "Maintenance mode", desc: "Show a holding page to visitors while you work.", icon: "ti-tool", tone: "plum",
      fields: [
        { name: "maintenance", label: "Enable maintenance mode", type: "switch", hint: "Admins can still sign in.", default: false },
        { name: "maintMsg", label: "Message shown to visitors", type: "textarea", col: 2, rows: 3, max: 240, default: "We are making a few improvements and will be back shortly. Thank you for your patience." },
      ],
    },
  ],
};

export default function StoreSettings() {
  return <SettingsPage cfg={cfg} />;
}
