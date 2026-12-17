import { SettingsPage, type SettingsConfig } from "@/components/engine";
import { E, F, N, S, T, W, urlOk } from "./shared/fields";

const cfg: SettingsConfig = {
  group: "settings", current: "generalSettings", key: "general-settings", title: "General Settings", icon: "ti-settings",
  desc: "Business identity, language, date and number formats, and the store currency.",
  sections: [
    {
      title: "Business details", desc: "Shown on invoices, emails and the storefront footer.", icon: "ti-building-store", tone: "gold", fields: [
        T("businessName", "Business name", { required: true, max: 60, default: "Dreams POS Retail" }),
        T("legalName", "Legal entity name", { max: 80, default: "Dreams Retail Private Limited" }),
        E("contactEmail", "Contact email", { required: true, default: "hello@dreamspos.example" }),
        F("phone", "Phone", "tel", { default: "+91 98450 12345", validate: (v) => (v && !/^\+?[\d\s-]{8,16}$/.test(String(v)) ? "Enter a valid phone number." : "") }),
        F("website", "Website", "url", { default: "https://dreamspos.example", validate: urlOk, col: 2 }),
      ],
    },
    {
      title: "Language & formats", desc: "How dates, times and numbers appear across the admin and the storefront.", icon: "ti-language", tone: "sky", fields: [
        S("language", "Language", [["en", "English"], ["hi", "Hindi"], ["ta", "Tamil"], ["mr", "Marathi"]], { default: "en" }),
        S("timezone", "Time zone", [["Asia/Kolkata", "(UTC+05:30) India Standard Time"], ["Asia/Dubai", "(UTC+04:00) Gulf Standard Time"], ["Asia/Singapore", "(UTC+08:00) Singapore"], ["Europe/London", "(UTC+00:00) London"], ["America/New_York", "(UTC−05:00) New York"]], { default: "Asia/Kolkata" }),
        S("dateFormat", "Date format", [["DD/MM/YYYY", "31/12/2026"], ["MM/DD/YYYY", "12/31/2026"], ["YYYY-MM-DD", "2026-12-31"], ["D MMM YYYY", "31 Dec 2026"]], { default: "D MMM YYYY" }),
        S("timeFormat", "Time format", [["12h", "12-hour (6:30 PM)"], ["24h", "24-hour (18:30)"]], { default: "12h" }),
        S("numberFormat", "Number format", [["en-IN", "1,23,456.78 (Indian)"], ["en-US", "123,456.78"], ["de-DE", "123.456,78"]], { default: "en-IN" }),
        S("weekStart", "Week starts on", [["monday", "Monday"], ["sunday", "Sunday"], ["saturday", "Saturday"]], { default: "monday" }),
      ],
    },
    {
      title: "Currency", desc: "Prices are stored in the base currency and displayed with these rules.", icon: "ti-currency-rupee", tone: "sage", fields: [
        S("currency", "Store currency", [["INR", "Indian Rupee (₹)"], ["USD", "US Dollar ($)"], ["EUR", "Euro (€)"], ["GBP", "Pound Sterling (£)"], ["AED", "UAE Dirham (AED)"]], { default: "INR" }),
        S("symbolPosition", "Symbol position", [["before", "Before amount (₹100)"], ["after", "After amount (100₹)"]], { default: "before" }),
        N("decimals", "Decimal places", { min: 0, max: 4, step: 1, default: 2, hint: "Use 0 for whole-rupee pricing." }),
        W("showCurrencyCode", "Show currency code on invoices", { default: true, hint: "Prints INR next to totals." }),
      ],
    },
  ],
};

export default function GeneralSettings() {
  return <SettingsPage cfg={cfg} />;
}
