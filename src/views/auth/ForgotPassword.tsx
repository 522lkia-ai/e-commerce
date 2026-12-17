import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import AuthFrame from "@/components/auth/AuthFrame";
import { BackLink, Field, Hero, SubmitButton } from "@/components/auth/AuthParts";
import { all_routes } from "@/routes/all_routes";
import { authService } from "@/core/api/services/authService";
import { EMAIL_PATTERN } from "@/core/auth/validation";
import { notify } from "@/core/ui/feedback";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!EMAIL_PATTERN.test(email.trim())) return setError("Enter a valid email address.");
    setError(undefined);
    setBusy(true);
    try {
      await authService.forgotPassword(email.trim());
      setSent(true);
    } catch {
      notify.error("Could not send the reset link. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthFrame>
      {sent ? (
        <div>
          <Hero icon="ti-mail-check" title="Check your inbox">
            If an account exists for <b className="text-ink">{email.trim()}</b>, a reset link is on its way.
          </Hero>
          <div className="mt-6 space-y-3">
            <Link to={all_routes.resetPassword} className="btn-primary btn-lg w-full !rounded-xl font-bold">
              <span>Open reset link (demo)</span><i className="ti ti-arrow-right" />
            </Link>
            <button type="button" className="btn-soft w-full" onClick={() => notify.info("Reset link sent again")}>
              <i className="ti ti-refresh" />Send again
            </button>
          </div>
        </div>
      ) : (
        <div>
          <Hero icon="ti-key" title="Forgot your password?">Enter your email and we will send you a link to reset it.</Hero>
          <form className="mt-7 space-y-4" noValidate onSubmit={submit}>
            <Field id="email" label="Email address" type="email" placeholder="you@store.com" autoComplete="email" value={email} error={error} onChange={(v) => { setEmail(v); setError(undefined); }} />
            <SubmitButton label="Send reset link" busyLabel="Sending…" icon="ti-send" busy={busy} />
          </form>
        </div>
      )}
      <BackLink to={all_routes.login}>Back to sign in</BackLink>
    </AuthFrame>
  );
}
