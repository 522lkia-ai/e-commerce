"use no memo";
/* System Settings (`system` in `M_modules_pages_settings`): maintenance & cache, backups & retention, security,
   plus the Danger zone card. "Clear cache" and "Back up now" stamp lastCache / lastBackup in the saved settings and
   update the notes under the first section (the notes always start from the fixed demo text, as in the original).
   "Clear demo data" confirms, then resetDemo() clears the catalog, shop and module stores and reloads the page. */
import { useState } from "react";
import { toast } from "@/components/engine";
import { IconTile } from "@/components/ui/Person";
import { confirmBox } from "@/components/prime/ConfirmBox";
import { resetDemo } from "@/core/data/catalog";
import { persistSettings } from "@/core/data/mstore";
import SettingsForm, { type SettingsFormConfig } from "./shared/SettingsForm";
import { F, N, S, T, W } from "./shared/fields";

const KEY = "system-settings";

function DangerZone() {
  const wipe = async () => {
    if (await confirmBox({ title: "Clear all demo data?", message: "Every change you made in this demo will be lost and the page will reload with fresh sample data.", confirm: "Clear data", icon: "ti-trash" })) resetDemo();
  };
  return (
    <section className="oc rise p-5 sm:p-6" id="xtra-0">
      <div className="section-head">
        <IconTile icon="ti-alert-triangle" tone="clay" size="2.5rem" />
        <div>
          <h2 className="oc-title">Danger zone</h2>
          <p className="text-[11px] text-muted">Actions here can’t be undone.</p>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line p-4">
        <div className="min-w-0">
          <p className="text-sm font-bold text-ink">Clear demo data</p>
          <p className="text-xs text-muted">Removes all products, orders, users and settings stored in this browser and restores the original demo content.</p>
        </div>
        <button type="button" id="sys-wipe" className="btn-danger" onClick={() => void wipe()}><i className="ti ti-trash" />Clear demo data</button>
      </div>
    </section>
  );
}

export default function SystemSettings() {
  const [cacheNote, setCacheNote] = useState("Last cleared 2 days ago");
  const [backupNote, setBackupNote] = useState("Last backup 9 hours ago");
  const [backingUp, setBackingUp] = useState(false);

  const cfg: SettingsFormConfig = {
    group: "settings", current: "systemSettings", key: KEY, title: "System Settings", icon: "ti-server-cog",
    desc: "Maintenance, caching, backups, data retention and sign-in security.",
    heroActions: [
      {
        id: "cache", label: "Clear cache", icon: "ti-eraser",
        run: (ctx) => { ctx.store.lastCache = new Date().toISOString(); persistSettings(KEY); setCacheNote("Last cleared just now"); toast("Cache cleared: 1,284 entries removed"); },
      },
      {
        id: "backup", label: "Back up now", icon: "ti-database-export", disabled: backingUp,
        run: (ctx) => {
          setBackingUp(true);
          setTimeout(() => { setBackingUp(false); ctx.store.lastBackup = new Date().toISOString(); persistSettings(KEY); setBackupNote("Last backup just now"); toast("Backup completed (48.2 MB)"); }, 900);
        },
      },
    ],
    sections: [
      {
        title: "Maintenance & cache", desc: "Take the storefront offline for updates and tune caching.", icon: "ti-tool", tone: "gold",
        extra: () => <p className="flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-muted"><span id="cache-note">{cacheNote}</span><span id="backup-note">{backupNote}</span></p>,
        fields: [
          W("maintenance", "Maintenance mode", { default: false, col: 2, hint: "Shoppers see the maintenance page. Admins can still sign in." }),
          F("maintenanceMsg", "Maintenance message", "textarea", { col: 2, rows: 2, max: 160, default: "We are making the store even better. Back shortly." }),
          T("allowIps", "Allowed IP addresses", { default: "103.21.0.2", hint: "Comma-separated. These can browse during maintenance.", validate: (v) => (v && !String(v).split(",").every((p) => /^\d{1,3}(\.\d{1,3}){3}$/.test(p.trim())) ? "Enter valid IPv4 addresses separated by commas." : "") }),
          N("cacheTtl", "Cache lifetime (minutes)", { min: 1, max: 1440, step: 1, default: 60 }),
        ],
      },
      {
        title: "Backups & retention", desc: "How often data is saved and how long records are kept.", icon: "ti-database", tone: "sky", fields: [
          S("backupFreq", "Backup schedule", [["off", "Off"], ["daily", "Daily"], ["weekly", "Weekly"]], { default: "daily" }),
          F("backupTime", "Backup time", "time", { default: "02:30" }),
          N("backupKeep", "Keep backups for (days)", { min: 1, max: 90, step: 1, default: 14 }),
          N("logDays", "Keep activity logs (days)", { min: 30, max: 730, step: 1, default: 180, hint: "Audit logs are kept for at least one year." }),
          N("cartDays", "Delete abandoned carts after (days)", { min: 1, max: 365, step: 1, default: 30 }),
          S("guestData", "Guest checkout data", [["keep", "Keep with the order"], ["anon90", "Anonymise after 90 days"]], { default: "anon90" }),
        ],
      },
      {
        title: "Security", desc: "Sign-in policies for all admin users.", icon: "ti-shield-lock", tone: "clay", fields: [
          W("enforce2fa", "Require two-factor for all admins", { default: false, hint: "Users without 2FA are asked to set it up at next sign-in." }),
          W("forceHttps", "Force HTTPS", { default: true, hint: "Redirects every request to a secure connection." }),
          N("sessionTimeout", "Session timeout (minutes)", { min: 5, max: 1440, step: 5, default: 60, required: true }),
          N("maxAttempts", "Lock account after failed sign-ins", { min: 3, max: 10, step: 1, default: 5 }),
          N("minPassword", "Minimum password length", { min: 8, max: 32, step: 1, default: 10 }),
          W("ipAllow", "Restrict admin access to allowed IPs", { default: false }),
        ],
      },
    ],
  };
  return <SettingsForm cfg={cfg} after={<DangerZone />} />;
}
