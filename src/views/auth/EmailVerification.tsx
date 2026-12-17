import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AuthFrame from "@/components/auth/AuthFrame";
import { BackLink, Hero, SubmitButton } from "@/components/auth/AuthParts";
import OtpInput from "@/components/auth/OtpInput";
import { useResendTimer } from "@/components/auth/useResendTimer";
import { all_routes } from "@/routes/all_routes";
import { authService } from "@/core/api/services/authService";
import { DEMO } from "@/core/auth/demo";
import { notify } from "@/core/ui/feedback";

export default function EmailVerification() {
  const navigate = useNavigate();
  const email = (useLocation().state as { email?: string } | null)?.email ?? DEMO.email;
  const [code, setCode] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [busy, setBusy] = useState(false);
  const timer = useResendTimer();

  const verify = async (value: string) => {
    if (value.length < 6) return notify.warn("Enter the full 6-digit code.");
    setBusy(true);
    try {
      await authService.verifyCode(value);
      notify.success("Email verified");
      navigate(all_routes.login);
    } catch {
      setInvalid(true);
      setCode("");
      notify.error("That code is not right. Try again.");
      setBusy(false);
    }
  };

  return (
    <AuthFrame>
      <Hero icon="ti-mail-opened" title="Verify your email">
        We sent a 6-digit code to <b className="text-ink">{email}</b>.
      </Hero>
      <form className="mt-7 space-y-5" noValidate onSubmit={(e) => { e.preventDefault(); void verify(code); }}>
        <div data-field>
          <OtpInput value={code} invalid={invalid} onChange={(v) => { setCode(v); setInvalid(false); }} onComplete={(v) => void verify(v)} />
        </div>
        <SubmitButton label="Verify email" busyLabel="Verifying…" icon="ti-shield-check" busy={busy} />
      </form>
      <p className="mt-4 text-center text-[11px] text-muted">Demo code: <b className="text-ink">{DEMO.code}</b></p>
      <div className="mt-4 text-center text-xs text-muted">
        Did not get it?{" "}
        <button
          type="button"
          className="font-bold text-primary hover:underline disabled:text-muted disabled:no-underline"
          disabled={timer.left > 0}
          onClick={() => { notify.info("A new code is on its way"); timer.restart(); }}
        >
          {timer.label}
        </button>
      </div>
      <BackLink to={all_routes.login}>Back to sign in</BackLink>
    </AuthFrame>
  );
}
