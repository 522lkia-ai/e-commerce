import { SettingsPage, type SettingsConfig } from "@/components/engine";
import { M, N, P, S, T, W, reqIf } from "./shared/fields";

const cfg: SettingsConfig = {
  group: "settings", current: "paymentSettings", key: "payment-settings", title: "Payment Settings", icon: "ti-credit-card",
  desc: "Gateways, cash on delivery rules, capture mode and refund policy. Keys here are demo values.",
  sections: [
    {
      title: "Payment gateways", desc: "Enable the gateways customers can pay with. Keys are required while a gateway is on.", icon: "ti-plug-connected", tone: "gold", fields: [
        W("razorpayOn", "Razorpay", { default: true, col: 2, hint: "Cards, UPI, netbanking and wallets." }),
        T("razorpayKey", "Razorpay key ID", { default: "rzp_test_demo1234", validate: reqIf("razorpayOn", "Key ID is required while Razorpay is on.") }),
        P("razorpaySecret", "Razorpay key secret", { default: "demo-secret-razorpay", validate: reqIf("razorpayOn", "Secret is required while Razorpay is on.") }),
        W("stripeOn", "Stripe", { default: false, col: 2, hint: "International cards." }),
        T("stripeKey", "Stripe publishable key", { default: "pk_test_demo5678", validate: reqIf("stripeOn", "Publishable key is required while Stripe is on.") }),
        P("stripeSecret", "Stripe secret key", { default: "demo-secret-stripe", validate: reqIf("stripeOn", "Secret key is required while Stripe is on.") }),
        W("upiOn", "Direct UPI", { default: true, col: 2, hint: "Collect payments to your own UPI ID." }),
        T("upiId", "UPI ID", { default: "dreamspos@okbank", placeholder: "name@bank", validate: (v, vals) => (vals.upiOn && !/^[\w.-]{2,}@[a-z]{2,}$/i.test(String(v)) ? "Enter a valid UPI ID, like name@bank." : "") }),
      ],
    },
    {
      title: "Cash on delivery", desc: "Limits that keep COD orders low-risk.", icon: "ti-cash", tone: "sage", fields: [
        W("codOn", "Accept cash on delivery", { default: true, col: 2 }),
        M("codMin", "Minimum order value", { default: 299 }),
        M("codMax", "Maximum order value", { default: 15000, validate: (v, vals) => (vals.codMin !== "" && v !== "" && Number(v) < Number(vals.codMin) ? "Maximum must be at least the minimum." : "") }),
        M("codFee", "COD handling fee", { default: 40, hint: "Added at checkout. Use 0 to waive it." }),
        S("codVerify", "Verification", [["none", "None"], ["otp", "SMS OTP before dispatch"], ["call", "Confirmation call"]], { default: "otp" }),
      ],
    },
    {
      title: "Capture & refunds", desc: "When money is taken and how it goes back.", icon: "ti-arrow-back-up", tone: "sky", fields: [
        S("captureMode", "Capture mode", [["auto", "Automatic on order"], ["manual", "Manual (authorise first)"]], { default: "auto" }),
        N("authHoldDays", "Authorisation hold (days)", { min: 1, max: 7, step: 1, default: 5, hint: "Manual capture only. 1 to 7 days." }),
        N("refundWindow", "Refund window (days)", { min: 0, max: 90, step: 1, default: 14 }),
        S("refundMethod", "Refund to", [["original", "Original payment method"], ["credit", "Store credit"], ["either", "Customer’s choice"]], { default: "original" }),
        W("partialRefunds", "Allow partial refunds", { default: true }),
        W("autoRefundCancelled", "Auto-refund cancelled orders", { default: true }),
      ],
    },
  ],
};

export default function PaymentSettings() {
  return <SettingsPage cfg={cfg} />;
}
