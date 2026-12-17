import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import AuthFrame from "@/components/auth/AuthFrame";
import { BackLink, Field, Hero, SubmitButton } from "@/components/auth/AuthParts";
import PasswordStrength from "@/components/auth/PasswordStrength";
import { all_routes } from "@/routes/all_routes";
import { authService } from "@/core/api/services/authService";
import { PASSWORD_RULE, strongEnough } from "@/core/auth/validation";
import { notify } from "@/core/ui/feedback";

interface Errors { password?: string; confirm?: string }

export default function ResetPassword() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Errors = {};
    if (!strongEnough(password)) next.password = PASSWORD_RULE;
    if (confirm !== password) next.confirm = "The passwords do not match.";
    setErrors(next);
    if (next.password || next.confirm) return;

    setBusy(true);
    try {
      await authService.resetPassword(password);
      setDone(true);
      notify.success("Password updated");
    } catch {
      notify.error("Could not update the password. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthFrame>
      {done ? (
        <div>
          <Hero icon="ti-circle-check" title="Password updated">You can now sign in with your new password.</Hero>
          <Link to={all_routes.login} className="btn-primary btn-lg mt-6 w-full !rounded-xl font-bold">
            <span>Continue to sign in</span><i className="ti ti-arrow-right" />
          </Link>
        </div>
      ) : (
        <div>
          <Hero icon="ti-lock-cog" title="Set a new password">Choose a strong password you have not used before.</Hero>
          <form className="mt-7 space-y-4" noValidate onSubmit={submit}>
            <Field
              id="password" label="New password" type="password" icon="ti-lock" placeholder="New password" autoComplete="new-password"
              value={password} error={errors.password} onChange={(v) => { setPassword(v); setErrors((s) => ({ ...s, password: undefined })); }}
              after={<PasswordStrength value={password} />}
            />
            <Field
              id="confirm" label="Confirm password" type="password" icon="ti-lock-check" placeholder="Repeat the password" autoComplete="new-password"
              value={confirm} error={errors.confirm} onChange={(v) => { setConfirm(v); setErrors((s) => ({ ...s, confirm: undefined })); }}
            />
            <SubmitButton label="Reset password" busyLabel="Saving…" icon="ti-check" busy={busy} />
          </form>
        </div>
      )}
      <BackLink to={all_routes.login}>Back to sign in</BackLink>
    </AuthFrame>
  );
}
