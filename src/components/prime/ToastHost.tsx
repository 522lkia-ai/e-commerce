import { Toast } from "primereact/toast";
import { registerToast } from "@/core/ui/feedback";

/**
 * Mount once near the app root; `notify.success` / `notify.error` render through it.
 * Each message uses the template's `.toast` card (see ToastContent): toned icon + one line, no close button.
 */
export default function ToastHost() {
  return (
    <Toast
      ref={registerToast}
      position="bottom-right"
      pt={{
        root: { className: "app-toast" },
        message: { className: "toast is-in" },
        content: { className: "contents" },
        transition: { classNames: "app-toast-fx", timeout: { enter: 300, exit: 300 } },
      }}
    />
  );
}
