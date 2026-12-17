import { SettingsPage, type SettingsConfig } from "@/components/engine";
import { F, N, S, T, W } from "./shared/fields";

const cfg: SettingsConfig = {
  group: "settings", current: "taxSettings", key: "tax-settings", title: "Tax Settings", icon: "ti-percentage",
  desc: "How tax is calculated and shown, your GST slabs, rounding and invoice numbering.",
  sections: [
    {
      title: "Tax calculation", desc: "Decide whether product prices already include tax.", icon: "ti-calculator", tone: "gold", fields: [
        W("taxEnabled", "Charge tax on orders", { default: true, col: 2 }),
        S("taxMode", "Prices are", [["inclusive", "Tax inclusive"], ["exclusive", "Tax exclusive"]], { default: "inclusive" }),
        S("taxBasis", "Calculate tax from", [["shipping", "Shipping address"], ["billing", "Billing address"], ["origin", "Store address"]], { default: "shipping" }),
        S("rounding", "Rounding", [["nearest", "Nearest rupee"], ["up", "Round up"], ["down", "Round down"], ["none", "No rounding"]], { default: "nearest" }),
        S("roundingLevel", "Round at", [["line", "Each line item"], ["invoice", "Invoice total"]], { default: "invoice" }),
        W("showTaxBreakup", "Show tax breakup in cart", { default: true }),
        W("shippingTaxable", "Charge tax on shipping", { default: true }),
      ],
    },
    {
      title: "GST rates", desc: "Slabs available when assigning tax to products. Maximum 100%.", icon: "ti-receipt-tax", tone: "sage", fields: [
        S("defaultRate", "Default slab for new products", [["0", "0%"], ["5", "5%"], ["12", "12%"], ["18", "18%"], ["28", "28%"]], { default: "18" }),
        N("rateEssential", "Essentials slab (%)", { min: 0, max: 100, step: 0.5, default: 5 }),
        N("rateStandard", "Standard slab (%)", { min: 0, max: 100, step: 0.5, default: 18 }),
        N("rateLuxury", "Luxury slab (%)", { min: 0, max: 100, step: 0.5, default: 28, validate: (v, vals) => (v !== "" && vals.rateStandard !== "" && Number(v) < Number(vals.rateStandard) ? "Luxury slab should not be lower than the standard slab." : "") }),
        W("splitGst", "Split into CGST and SGST for in-state sales", { default: true, col: 2 }),
      ],
    },
    {
      title: "Registration & invoices", desc: "Printed on every tax invoice.", icon: "ti-file-invoice", tone: "sky", fields: [
        T("gstin", "GSTIN", { default: "29ABCDE1234F1Z5", max: 15, hint: "15 characters, e.g. 29ABCDE1234F1Z5.", validate: (v) => (v && !/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(String(v).toUpperCase()) ? "Enter a valid 15-character GSTIN." : "") }),
        T("pan", "PAN", { default: "ABCDE1234F", max: 10, validate: (v) => (v && !/^[A-Z]{5}\d{4}[A-Z]$/.test(String(v).toUpperCase()) ? "PAN looks like ABCDE1234F." : "") }),
        T("invoicePrefix", "Invoice prefix", { required: true, default: "INV-", max: 10, validate: (v) => (v && !/^[A-Za-z0-9-]{2,10}$/.test(String(v)) ? "Use 2 to 10 letters, numbers or hyphens." : "") }),
        N("invoiceStart", "Next invoice number", { required: true, min: 1, max: 99999999, step: 1, default: 20481 }),
        T("taxLabel", "Tax label", { default: "GST", max: 12 }),
        S("invoicePaper", "Invoice paper size", [["a4", "A4"], ["a5", "A5"], ["thermal", "80 mm thermal receipt"]], { default: "a4" }),
        F("invoiceFooter", "Invoice footer note", "textarea", { col: 2, max: 200, rows: 2, default: "Thank you for shopping with us. Goods once sold can be returned within 14 days." }),
      ],
    },
  ],
};

export default function TaxSettings() {
  return <SettingsPage cfg={cfg} />;
}
