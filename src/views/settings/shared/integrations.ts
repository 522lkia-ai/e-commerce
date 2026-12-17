/* Integrations demo data (`INTEG`, `G`, `CATS` in `M_modules_pages_settings`), stored as mstore collection "integrations". */
import { ago, coll } from "@/core/data/mstore";

export interface Integration {
  id: string;
  name: string;
  category: string;
  desc: string;
  grad: keyof typeof G;
  connected: boolean;
  env: string;
  sync: boolean;
  webhook: string;
  apiKey: string;
  connectedAt: string | null;
}

export const G = {
  blue: ["#0b4aa8", "#3b82f6"], purple: ["#5b3bd1", "#8b7bff"], navy: ["#1f2937", "#4b5563"], orange: ["#b45a32", "#f0a27f"], green: ["#3d7a55", "#6fd39a"],
  red: ["#a8342a", "#e0583a"], teal: ["#0E8A9C", "#22B8CF"], gold: ["#7a4b06", "#e8a93a"], pink: ["#c0577f", "#f472b6"], sky: ["#2f6694", "#4f86b5"],
} as const;

const INTEG: [string, string, string, keyof typeof G, 0 | 1][] = [
  ["Razorpay", "Payments", "Cards, UPI and netbanking checkout built for India.", "blue", 1], ["Stripe", "Payments", "Accept international cards and wallets.", "purple", 1], ["PayPal", "Payments", "Let overseas customers pay with PayPal.", "sky", 0],
  ["Shiprocket", "Shipping", "Multi-carrier labels, pickups and NDR handling.", "orange", 1], ["Delhivery", "Shipping", "Pan-India surface and express delivery.", "red", 1], ["Blue Dart", "Shipping", "Premium air and ground express service.", "blue", 0], ["FedEx", "Shipping", "International shipping with live rates.", "purple", 0],
  ["Google Analytics", "Analytics", "Traffic, funnels and conversion tracking.", "gold", 1], ["Meta Pixel", "Analytics", "Measure ads and build retargeting audiences.", "sky", 0], ["Hotjar", "Analytics", "Heatmaps and session recordings.", "red", 0],
  ["Mailchimp", "Marketing", "Newsletters and audience segments.", "gold", 1], ["Klaviyo", "Marketing", "Flows for abandoned carts and win-backs.", "navy", 0], ["WhatsApp Business", "Marketing", "Order updates and offers over WhatsApp.", "green", 1],
  ["Zoho Books", "Accounting", "Sync invoices, expenses and GST filings.", "red", 0], ["QuickBooks", "Accounting", "Automatic bookkeeping for every sale.", "green", 0], ["Tally Prime", "Accounting", "Push vouchers into Tally every night.", "teal", 1],
];

export const CATS = ["Payments", "Shipping", "Analytics", "Marketing", "Accounting"];

export const integrations = (): Integration[] => coll<Integration>("integrations", () => INTEG.map((x, i) => ({
  id: "INT-" + (101 + i), name: x[0], category: x[1], desc: x[2], grad: x[3], connected: !!x[4], env: "live", sync: true, webhook: "",
  apiKey: x[4] ? "demo_live_" + x[0].toLowerCase().replace(/\W/g, "").slice(0, 6) + "_4f2a91" : "", connectedAt: x[4] ? ago(10 + i * 6) : null,
})));
