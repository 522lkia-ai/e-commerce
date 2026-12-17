import { SettingsPage, type SettingsConfig } from "@/components/engine";
import { F, M, N, S, T, W } from "./shared/fields";

const cfg: SettingsConfig = {
  group: "settings", current: "shippingSettings", key: "shipping-settings", title: "Shipping Settings", icon: "ti-truck",
  desc: "Where parcels ship from, what shipping costs and how fast you promise delivery.",
  sections: [
    {
      title: "Origin address", desc: "Used to calculate rates and print labels.", icon: "ti-map-pin", tone: "gold", fields: [
        T("originName", "Warehouse name", { required: true, default: "Dreams Fulfilment Hub", max: 60 }),
        F("originPhone", "Contact phone", "tel", { default: "+91 98450 12345" }),
        T("originAddress", "Address", { required: true, default: "14, Industrial Layout, Peenya", col: 2, max: 120 }),
        T("originCity", "City", { required: true, default: "Bengaluru" }),
        T("originState", "State", { required: true, default: "Karnataka" }),
        T("originPin", "PIN code", { required: true, default: "560058", validate: (v) => (v && !/^\d{6}$/.test(String(v)) ? "PIN code must be 6 digits." : "") }),
        S("originCountry", "Country", ["India", "United Arab Emirates", "Singapore"], { default: "India" }),
      ],
    },
    {
      title: "Rates & fees", desc: "Free-shipping threshold, flat rate and handling.", icon: "ti-receipt", tone: "sage", fields: [
        M("freeThreshold", "Free shipping above", { default: 999, hint: "Set to 0 to disable free shipping." }),
        M("flatRate", "Flat shipping rate", { default: 60 }),
        M("handlingFee", "Handling fee per order", { default: 15 }),
        W("handlingTaxable", "Charge tax on handling fee", { default: false }),
        S("weightUnit", "Weight unit", [["kg", "Kilograms"], ["g", "Grams"], ["lb", "Pounds"]], { default: "kg" }),
        S("dimUnit", "Dimension unit", [["cm", "Centimetres"], ["in", "Inches"]], { default: "cm" }),
      ],
    },
    {
      title: "Packaging & delivery promise", desc: "Defaults for packing and the delivery times shown at checkout.", icon: "ti-package", tone: "sky", fields: [
        S("defaultBox", "Default packaging", [["poly", "Poly mailer"], ["small", "Small box (20×15×10 cm)"], ["medium", "Medium box (30×25×15 cm)"], ["large", "Large box (45×35×25 cm)"]], { default: "small" }),
        N("boxWeight", "Packaging weight (g)", { min: 0, max: 5000, step: 10, default: 120 }),
        N("processingDays", "Processing time (days)", { min: 0, max: 14, step: 1, default: 1 }),
        F("cutoff", "Same-day dispatch cut-off", "time", { default: "15:00" }),
        N("stdDays", "Standard delivery (days)", { min: 1, max: 30, step: 1, default: 5 }),
        N("expressDays", "Express delivery (days)", { min: 1, max: 14, step: 1, default: 2, validate: (v, vals) => (v !== "" && vals.stdDays !== "" && Number(v) > Number(vals.stdDays) ? "Express can’t be slower than standard." : "") }),
        W("insurance", "Insure shipments over ₹5,000", { default: true }),
        W("sameDay", "Offer same-day delivery in metro cities", { default: false }),
      ],
    },
  ],
};

export default function ShippingSettings() {
  return <SettingsPage cfg={cfg} />;
}
