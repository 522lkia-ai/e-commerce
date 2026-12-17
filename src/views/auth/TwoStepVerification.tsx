import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AuthFrame from "@/components/auth/AuthFrame";
import { BackLink, Hero, SubmitButton } from "@/components/auth/AuthParts";
import OtpInput from "@/components/auth/OtpInput";
import { useResendTimer } from "@/components/auth/useResendTimer";
import { all_routes } from "@/routes/all_routes";
import { authService } from "@/core/api/services/authService";
import { saveSession } from "@/core/auth/authStorage";
import { DEMO } from "@/core/auth/demo";
import { notify } from "@/core/ui/feedback";
import { useAppDispatch } from "@/redux/hooks";
import { signedIn } from "@/redux/slices/authSlice";

type Method = "app" | "sms";
const HOW: Record<Method, string> = {
  app: "Open your authenticator app and enter the current code.",
  sms: "We texted a code to +91 98••• ••210.",
};

export default function TwoStepVerification() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: { pathname: string } } | null)?.from?.pathname ?? all_routes.index;
  const [method, setMethod] = useState<Method>("app");
  const [code, setCode] = useState("");
  const [trust, setTrust] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [busy, setBusy] = useState(false);
  const timer = useResendTimer();

  const verify = async (value: string) => {
    if (value.length < 6) return notify.warn("Enter the full 6-digit code.");
    setBusy(true);
    try {
      const session = await authService.verifyCode(value);
      saveSession(session, trust);
      dispatch(signedIn(session));
      notify.success("Verified. Welcome back!");
      navigate(from, { replace: true });
    } catch {
      setInvalid(true);
      setCode("");
      notify.error("That code is not right. Try again.");
      setBusy(false);
    }
  };

  return (
    <AuthFrame>
      <Hero icon="ti-device-mobile-code" title="Two-step verification">Enter the 6-digit code to finish signing in.</Hero>
      <div className="seg mx-auto mt-6 flex w-full justify-center" role="group" aria-label="Verification method">
        <button type="button" aria-pressed={method === "app"} className={`!flex-1 ${method === "app" ? "is-active" : ""}`} onClick={() => setMethod("app")}>
          <i className="ti ti-shield-lock mr-1" />Authenticator
        </button>
        <button type="button" aria-pressed={method === "sms"} className={`!flex-1 ${method === "sms" ? "is-active" : ""}`} onClick={() => setMethod("sms")}>
          <i className="ti ti-message mr-1" />SMS
        </button>
      </div>
      <p className="mt-4 text-center text-xs text-muted">{HOW[method]}</p>
      <form className="mt-5 space-y-5" noValidate onSubmit={(e) => { e.preventDefault(); void verify(code); }}>
        <div data-field>
          <OtpInput value={code} invalid={invalid} onChange={(v) => { setCode(v); setInvalid(false); }} onComplete={(v) => void verify(v)} />
        </div>
        <label className="flex items-center gap-2 text-xs text-muted">
          <input type="checkbox" className="cb" id="trust" checked={trust} onChange={(e) => setTrust(e.target.checked)} />Trust this device for 30 days
        </label>
        <SubmitButton label="Verify and continue" busyLabel="Verifying…" icon="ti-shield-check" busy={busy} />
      </form>
      <p className="mt-4 text-center text-[11px] text-muted">Demo code: <b className="text-ink">{DEMO.code}</b></p>
      <div className="mt-3 text-center text-xs text-muted">
        Using SMS?{" "}
        <button
          type="button"
          className="font-bold text-primary hover:underline disabled:text-muted disabled:no-underline"
          disabled={timer.left > 0}
          onClick={() => { notify.info("Code sent to +91 98••• ••210"); timer.restart(); }}
        >
          {timer.label}
        </button>
      </div>
      <BackLink to={all_routes.login}>Use a different account</BackLink>
    </AuthFrame>
  );
}
