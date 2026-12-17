import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthFrame from "@/components/auth/AuthFrame";
import { Field, Hero, SubmitButton } from "@/components/auth/AuthParts";
import PasswordStrength from "@/components/auth/PasswordStrength";
import { all_routes } from "@/routes/all_routes";
import { authService } from "@/core/api/services/authService";
import { EMAIL_PATTERN, PASSWORD_RULE, strongEnough } from "@/core/auth/validation";
import { notify } from "@/core/ui/feedback";

interface Errors { name?: string; email?: string; password?: string }

export default function Register() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  const clear = (key: keyof Errors) => setErrors((s) => ({ ...s, [key]: undefined }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Errors = {};
    if (name.trim().length < 2) next.name = "Enter your full name.";
    if (!EMAIL_PATTERN.test(email.trim())) next.email = "Enter a valid email address.";
    if (!strongEnough(password)) next.password = PASSWORD_RULE;
    setErrors(next);
    if (!terms) notify.warn("Please accept the terms to continue.");
    if (Object.keys(next).length || !terms) return;

    setBusy(true);
    try {
      await authService.register({ name: name.trim(), email: email.trim(), password });
      notify.success("Account created. Check your email.");
      navigate(all_routes.emailVerification, { state: { email: email.trim() } });
    } catch {
      notify.error("Could not create the account. Try again.");
      setBusy(false);
    }
  };

  return (
    <AuthFrame>
      <Hero icon="ti-user-plus" title="Create your account">Start running your store in minutes. No card needed.</Hero>
      <form className="mt-7 space-y-4" noValidate onSubmit={submit}>
        <Field id="name" label="Full name" icon="ti-user" placeholder="Your name" autoComplete="name" value={name} error={errors.name} onChange={(v) => { setName(v); clear("name"); }} />
        <Field id="email" label="Work email" type="email" placeholder="you@store.com" autoComplete="email" value={email} error={errors.email} onChange={(v) => { setEmail(v); clear("email"); }} />
        <Field
          id="password" label="Password" type="password" icon="ti-lock" placeholder="Create a password" autoComplete="new-password"
          value={password} error={errors.password} onChange={(v) => { setPassword(v); clear("password"); }}
          after={<PasswordStrength value={password} />}
        />
        <div data-field>
          <label className="flex items-start gap-2 text-xs text-muted">
            <input type="checkbox" className="cb mt-0.5" id="terms" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
            {/* bare text and links as flex items (gap-2 between them), like the template */}
            I agree to the <Link to={all_routes.terms} className="font-semibold text-primary hover:underline">Terms</Link> and{" "}
            <Link to={all_routes.privacyPolicy} className="font-semibold text-primary hover:underline">Privacy Policy</Link>
          </label>
        </div>
        <SubmitButton label="Create account" busyLabel="Creating account…" icon="ti-sparkles" busy={busy} />
      </form>
      <p className="mt-5 text-center text-xs text-muted">
        Already have an account? <Link to={all_routes.login} className="font-bold text-primary hover:underline">Sign in</Link>
      </p>
    </AuthFrame>
  );
}
