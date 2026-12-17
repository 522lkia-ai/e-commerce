import type { Toast, ToastMessage } from "primereact/toast";
import ToastContent from "@/components/prime/ToastContent";

// ToastHost registers its PrimeReact <Toast> here so any code can call notify.* without prop drilling.
let toastInstance: Toast | null = null;

export function registerToast(instance: Toast | null): void {
  toastInstance = instance;
}

/** `icon` overrides the tone's default icon (the dashboard toasts always show a check, whatever their colour). */
export interface NotifyOptions {
  icon?: string;
}

function show(severity: ToastMessage["severity"], summary: string, detail?: string, options?: NotifyOptions): void {
  toastInstance?.show({ severity, life: 3200, closable: false, content: <ToastContent severity={severity} summary={summary} detail={detail} icon={options?.icon} /> });
}

export const notify = {
  success: (summary: string, detail?: string, options?: NotifyOptions) => show("success", summary, detail, options),
  error: (summary: string, detail?: string, options?: NotifyOptions) => show("error", summary, detail, options),
  warn: (summary: string, detail?: string, options?: NotifyOptions) => show("warn", summary, detail, options),
  info: (summary: string, detail?: string, options?: NotifyOptions) => show("info", summary, detail, options),
};
