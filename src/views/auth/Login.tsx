import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthFrame from "@/components/auth/AuthFrame";
import { Field, SubmitButton } from "@/components/auth/AuthParts";
import { all_routes } from "@/routes/all_routes";
import { authService, AuthError } from "@/core/api/services/authService";
import { saveSession } from "@/core/auth/authStorage";
import { DEMO } from "@/core/auth/demo";
import { EMAIL_PATTERN } from "@/core/auth/validation";
import { notify } from "@/core/ui/feedback";
import { useAppDispatch } from "@/redux/hooks";
import { signedIn } from "@/redux/slices/authSlice";

interface Errors { email?: string; password?: string }

export default function Login() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState<string>(DEMO.email);
  const [password, setPassword] = useState<string>(DEMO.password);
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname ?? all_routes.index;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Errors = {};
    if (!EMAIL_PATTERN.test(email.trim())) next.email = "Enter a valid email address.";
    if (!password) next.password = "Enter your password.";
    setErrors(next);
    if (next.email || next.password) return;

    setBusy(true);
    try {
      const session = await authService.login(email, password);
      saveSession(session, remember);
      dispatch(signedIn(session));
      notify.success("Signed in. Redirecting…");
      navigate(from, { replace: true });
    } catch (err) {
      setErrors({ password: err instanceof AuthError ? err.message : "Could not sign in. Try again." });
      setBusy(false);
    }
  };

  return (
    <AuthFrame variant="login">
      <div className="flex items-center gap-4">
        <span className="hero-ico !size-12 !rounded-2xl !text-2xl"><i className="ti ti-lock-open" /></span>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Admin sign in</p>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">Welcome back</h1>
        </div>
      </div>
      <p className="mt-3 text-sm text-muted">Sign in to your Dreams POS workspace to continue.</p>

      <form className="mt-6 space-y-4" noValidate onSubmit={submit}>
        <Field id="email" label="Email address" type="email" placeholder="you@store.com" autoComplete="username" value={email} error={errors.email} onChange={(v) => { setEmail(v); setErrors((s) => ({ ...s, email: undefined })); }} />
        <Field
          id="password" label="Password" type="password" icon="ti-lock" placeholder="Enter your password" autoComplete="current-password"
          value={password} error={errors.password}
          onChange={(v) => { setPassword(v); setErrors((s) => ({ ...s, password: undefined })); }}
          aside={<Link to={all_routes.forgotPassword} className="mb-1.5 text-[11px] font-semibold text-primary hover:underline">Forgot password?</Link>}
        />
        <label className="flex items-center gap-2 text-xs text-muted">
          <input type="checkbox" className="cb" id="remember" checked={remember} onChange={(e) => setRemember(e.target.checked)} />Keep me signed in on this device
        </label>
        <SubmitButton label="Sign in" busyLabel="Signing in…" busy={busy} shine />
      </form>

      <div className="my-5 flex items-center gap-3 text-[11px] text-muted">
        <span className="h-px flex-1 bg-line" />or continue with<span className="h-px flex-1 bg-line" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" className="btn-soft" onClick={() => notify.info("Google sign-in is disabled in this demo")}><i className="ti ti-brand-google" />Google</button>
        <button type="button" className="btn-soft" onClick={() => notify.info("Microsoft sign-in is disabled in this demo")}><i className="ti ti-brand-windows" />Microsoft</button>
      </div>

      <div className="mt-5 flex items-center justify-between gap-2 rounded-2xl bg-surface-2 p-3 text-[11px] text-muted">
        <span><b className="text-ink">Demo:</b> {DEMO.email} · {DEMO.password}</span>
        <button type="button" className="whitespace-nowrap font-bold text-primary hover:underline" onClick={() => { setEmail(DEMO.email); setPassword(DEMO.password); setErrors({}); }}>
          Use demo
        </button>
      </div>
      <p className="mt-5 text-center text-xs text-muted">
        New to Dreams POS? <Link to={all_routes.register} className="font-bold text-primary hover:underline">Create an account</Link>
      </p>
    </AuthFrame>
  );
}
