import { SettingsPage, type SettingsConfig } from "@/components/engine";
import { urlOk } from "./shared/helpers";

const S = (v: unknown) => String(v ?? "");

const cfg: SettingsConfig = {
  group: "store", current: "storeProfile", key: "store-profile", title: "Store Profile", icon: "ti-building-store",
  desc: "Your business identity, address, tax details and opening hours as customers and invoices see them.",
  sections: [
    {
      title: "Business details", desc: "Shown on invoices, emails and the storefront footer.", icon: "ti-building-store", tone: "gold",
      fields: [
        { name: "name", label: "Business name", required: true, default: "Dreams POS Retail", max: 60 },
        { name: "tagline", label: "Tagline", default: "Everyday essentials, delivered fast", max: 90 },
        { name: "logoColor", label: "Brand colour", type: "color", default: "#c98a1b", hint: "Used for the logo tile and email accents." },
        { name: "logoText", label: "Logo initials", default: "DP", max: 3, required: true, hint: "Up to 3 characters." },
      ],
    },
    {
      title: "Address", desc: "Registered business and pickup address.", icon: "ti-map-pin", tone: "sage",
      fields: [
        { name: "address", label: "Street address", required: true, default: "42, Residency Road", col: 2 },
        { name: "city", label: "City", required: true, default: "Bengaluru" },
        { name: "state", label: "State", default: "Karnataka" },
        { name: "pin", label: "PIN code", required: true, default: "560025", validate: (v) => (/^\d{6}$/.test(S(v)) ? "" : "PIN code must be 6 digits.") },
        { name: "country", label: "Country", type: "select", options: ["India", "United States", "United Kingdom", "UAE", "Singapore"], default: "India" },
      ],
    },
    {
      title: "Tax & registration", desc: "Printed on every invoice.", icon: "ti-receipt-tax", tone: "sky",
      fields: [
        { name: "gst", label: "GSTIN", default: "29ABCDE1234F1Z5", placeholder: "29ABCDE1234F1Z5", validate: (v) => (!v || /^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(S(v)) ? "" : "Enter a valid 15 character GSTIN.") },
        { name: "pan", label: "PAN", default: "ABCDE1234F", validate: (v) => (!v || /^[A-Z]{5}\d{4}[A-Z]$/.test(S(v)) ? "" : "PAN looks like ABCDE1234F.") },
      ],
    },
    {
      title: "Contact", desc: "Where customers and the support team reach you.", icon: "ti-phone", tone: "clay",
      fields: [
        { name: "email", label: "Support email", type: "email", required: true, default: "hello@dreamspos.example" },
        { name: "phone", label: "Phone", type: "tel", required: true, default: "+91 98450 12345", validate: (v) => (/^[+\d][\d\s-]{7,}$/.test(S(v)) ? "" : "Enter a valid phone number.") },
        { name: "website", label: "Website", type: "url", default: "https://dreamspos.example", validate: urlOk, col: 2 },
      ],
    },
    {
      title: "Opening hours", desc: "Used by the storefront and the live chat availability.", icon: "ti-clock", tone: "plum",
      fields: [
        { name: "weekOpen", label: "Weekdays open", type: "time", default: "09:00", required: true },
        { name: "weekClose", label: "Weekdays close", type: "time", default: "21:00", required: true, validate: (v, a) => (S(v) > S(a.weekOpen) ? "" : "Closing time must be after opening time.") },
        { name: "endOpen", label: "Weekends open", type: "time", default: "10:00", required: true },
        { name: "endClose", label: "Weekends close", type: "time", default: "20:00", required: true, validate: (v, a) => (S(v) > S(a.endOpen) ? "" : "Closing time must be after opening time.") },
        { name: "closedDay", label: "Weekly closed day", type: "select", options: [["", "Open all week"], "Monday", "Tuesday", "Sunday"], default: "" },
      ],
    },
    {
      title: "Social links", desc: "Linked from the storefront footer and emails.", icon: "ti-world", tone: "sky",
      fields: [
        { name: "instagram", label: "Instagram", type: "url", default: "https://instagram.com/dreamspos", validate: urlOk },
        { name: "facebook", label: "Facebook", type: "url", default: "https://facebook.com/dreamspos", validate: urlOk },
        { name: "x", label: "X (Twitter)", type: "url", default: "", validate: urlOk },
        { name: "youtube", label: "YouTube", type: "url", default: "", validate: urlOk },
      ],
    },
  ],
};

export default function StoreProfile() {
  return <SettingsPage cfg={cfg} />;
}
