import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthFrame from "@/components/auth/AuthFrame";
import { Field, SubmitButton } from "@/components/auth/AuthParts";
import { all_routes } from "@/routes/all_routes";
import { image_path } from "@/environment";
import { authService, AuthError } from "@/core/api/services/authService";
import { DEMO } from "@/core/auth/demo";
import { notify } from "@/core/ui/feedback";
import { useAppSelector } from "@/redux/hooks";

const avatarStyle = { "--s": "5rem", "--bg": "linear-gradient(135deg,#c98a1b,#e8a93a)" } as CSSProperties;

export default function LockScreen() {
  const navigate = useNavigate();
  const user = useAppSelector((s) => s.auth.user);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 10000);
    return () => clearInterval(t);
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password) return setError("Enter your password to unlock.");
    setError(undefined);
    setBusy(true);
    try {
      await authService.unlock(password);
      notify.success("Unlocked");
      navigate(all_routes.index);
    } catch (err) {
      setError(err instanceof AuthError ? err.message : "Could not unlock. Try again.");
      setBusy(false);
    }
  };

  return (
    <AuthFrame>
      <div className="text-center">
        <span className="avatar mx-auto" style={avatarStyle}><img src={`${image_path}/avatar/avatar-01.jpg`} alt="Admin" /></span>
        <p className="mt-4 text-xl font-extrabold text-ink">{user?.name ?? DEMO.user.name}</p>
        <p className="text-xs text-muted">{user?.role ?? DEMO.user.role} · {user?.email ?? DEMO.email}</p>
        <p className="mt-5 text-4xl font-extrabold tabular-nums tracking-tight text-ink" aria-live="off">
          {now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
        </p>
        <p className="text-xs text-muted">{now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</p>
      </div>
      <form className="mt-6 space-y-4" noValidate onSubmit={submit}>
        <Field
          id="password" label="Password" type="password" icon="ti-lock" placeholder="Enter your password to unlock" autoComplete="current-password" autoFocus
          value={password} error={error} onChange={(v) => { setPassword(v); setError(undefined); }}
        />
        <SubmitButton label="Unlock" busyLabel="Unlocking…" icon="ti-lock-open" busy={busy} />
      </form>
      <p className="mt-4 text-center text-[11px] text-muted">Demo password: <b className="text-ink">{DEMO.password}</b></p>
      <p className="mt-3 text-center text-xs text-muted">
        Not you? <Link to={all_routes.login} className="font-bold text-primary hover:underline">Sign in as someone else</Link>
      </p>
    </AuthFrame>
  );
}
