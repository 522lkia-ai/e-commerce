"use no memo";
/* Email Settings (`email` in `M_modules_pages_settings`): SMTP server, sender identity and notification switches.
   "Send test email" validates only the SMTP and sender fields, shows "Sending…" for 900 ms, then toasts with the
   current (unsaved) From address and host. */
import { useState } from "react";
import { toast } from "@/components/engine";
import SettingsForm, { type SettingsFormConfig } from "./shared/SettingsForm";
import { E, N, P, S, T, W } from "./shared/fields";

const SMTP_TEST = ["smtpHost", "smtpPort", "smtpUser", "smtpPass", "fromName", "fromEmail"];

const base: Omit<SettingsFormConfig, "heroActions"> = {
  group: "settings", current: "emailSettings", key: "email-settings", title: "Email Settings", icon: "ti-mail-cog",
  desc: "SMTP delivery, the sender identity and which events notify customers and staff.",
  sections: [
    {
      title: "SMTP server", desc: "Outgoing mail credentials. Use Send test email to check them before saving.", icon: "ti-server", tone: "gold", fields: [
        T("smtpHost", "SMTP host", { required: true, default: "smtp.mailprovider.example", validate: (v) => (v && !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(String(v)) ? "Enter a valid host name." : "") }),
        N("smtpPort", "Port", { required: true, min: 1, max: 65535, step: 1, default: 587 }),
        S("smtpSecurity", "Encryption", [["none", "None"], ["ssl", "SSL (port 465)"], ["tls", "TLS / STARTTLS (port 587)"]], { default: "tls" }),
        T("smtpUser", "Username", { required: true, default: "postmaster@dreamspos.example" }),
        P("smtpPass", "Password", { required: true, default: "demo-smtp-password" }),
      ],
    },
    {
      title: "Sender identity", desc: "What customers see in their inbox.", icon: "ti-id", tone: "sky", fields: [
        T("fromName", "From name", { required: true, default: "Dreams POS", max: 50 }),
        E("fromEmail", "From address", { required: true, default: "orders@dreamspos.example" }),
        E("replyTo", "Reply-to address", { default: "support@dreamspos.example" }),
        T("emailFooter", "Footer line", { default: "Dreams Retail Pvt Ltd, Bengaluru", max: 100 }),
      ],
    },
    {
      title: "Notifications", desc: "Choose which events send an email.", icon: "ti-bell-ringing", tone: "sage", fields: [
        W("nOrderPlaced", "Order confirmation", { default: true, hint: "Sent to the customer." }), W("nOrderShipped", "Order shipped", { default: true, hint: "With tracking link." }),
        W("nOrderDelivered", "Order delivered", { default: true }), W("nOrderCancelled", "Order cancelled", { default: true }),
        W("nRefund", "Refund issued", { default: true }), W("nAbandoned", "Abandoned cart reminder", { default: false, hint: "After 4 hours." }),
        W("nLowStock", "Low-stock alert (staff)", { default: true }), W("nNewCustomer", "New customer welcome", { default: true }),
      ],
    },
  ],
};

export default function EmailSettings() {
  const [sending, setSending] = useState(false);
  const cfg: SettingsFormConfig = {
    ...base,
    heroActions: [{
      id: "test", label: sending ? "Sending…" : "Send test email", icon: sending ? "ti-loader-2 animate-spin" : "ti-send", disabled: sending,
      run: (ctx) => {
        const { ok } = ctx.validate(SMTP_TEST);
        if (!ok) { toast("Fix the highlighted SMTP and sender fields first.", "warning"); return; }
        const v = ctx.values();
        setSending(true);
        setTimeout(() => { setSending(false); toast(`Test email sent to ${v.fromEmail} via ${v.smtpHost}`); }, 900);
      },
    }],
  };
  return <SettingsForm cfg={cfg} />;
}
