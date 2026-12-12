import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import Icon from "../components/ui/Icon";
import { Alert, Spinner } from "../components/ui/Primitives";
import { API_URL, errorMessage } from "../lib/api";
import { useTitle } from "../lib/hooks";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { freeShippingText, useStore } from "../context/StoreContext";

const GOOGLE_ERRORS = {
  google_state_missing: "Google sign-in session expired. Please try again.",
  google_state_mismatch: "Google sign-in could not be verified. Please try again.",
  google_failed: "Google sign-in failed. Please try again.",
  no_google_email: "Your Google account didn't share an email address.",
};

function AuthShell({ title, subtitle, children }) {
  const { config } = useStore();
  const free = freeShippingText(config);
  return (
    <div className="grid min-h-[calc(100vh-116px)] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-ink lg:block">
        <div className="absolute inset-0 bg-gradient-to-br from-[#2b2520] via-[#3d332a] to-[#9a7148] opacity-90" />
        <div className="relative flex h-full flex-col justify-between p-14 text-white">
          <Link to="/" className="font-display text-3xl font-bold tracking-[0.22em]">
            MANOR
          </Link>
          <div>
            <p className="font-display text-5xl leading-tight font-semibold">“Style is a way to say who you are without having to speak.”</p>
            <p className="mt-6 text-sm tracking-[0.2em] text-white/70 uppercase">Members get early access & private sales</p>
          </div>
          <div className="flex gap-8 text-sm text-white/80">
            {free && (
              <span className="flex items-center gap-2">
                <Icon name="truck" size={18} /> {free}
              </span>
            )}
            <span className="flex items-center gap-2">
              <Icon name="refresh" size={18} /> 7-day exchange
            </span>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-center px-4 py-14 sm:px-10">
        <div className="w-full max-w-md">
          <h1 className="font-display text-4xl font-semibold sm:text-5xl">{title}</h1>
          <p className="mt-3 text-sm text-muted">{subtitle}</p>
          <div className="mt-10">{children}</div>
        </div>
      </div>
    </div>
  );
}

function GoogleButton() {
  return (
    <a href={`${API_URL}/auth/google/login/`} className="flex h-12 w-full items-center justify-center gap-3 border border-line text-sm font-medium transition hover:border-ink">
      <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
        <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
      </svg>
      Continue with Google
    </a>
  );
}

function Divider() {
  return (
    <div className="my-6 flex items-center gap-4 text-xs tracking-widest text-muted uppercase">
      <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
    </div>
  );
}

function PasswordInput({ id, value, onChange, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input id={id} type={show ? "text" : "password"} required value={value} onChange={onChange} autoComplete={autoComplete} className="input pr-12" />
      <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute top-1/2 right-3 -translate-y-1/2 p-1 text-muted hover:text-ink">
        <Icon name={show ? "eye-off" : "eye"} size={18} />
      </button>
    </div>
  );
}

export function Login() {
  useTitle("Sign in");
  const { login, user } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(GOOGLE_ERRORS[params.get("error")] || "");
  const next = params.get("next") || "/account";

  if (user) return <Navigate to={user.is_staff && next === "/account" ? "/dashboard" : next} replace />;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const u = await login(identifier.trim(), password);
      toast(`Welcome back, ${u.first_name || u.username}!`);
      navigate(u.is_staff && next === "/account" ? "/dashboard" : next, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to track orders, save favourites and check out faster.">
      <GoogleButton />
      <Divider />
      <form onSubmit={submit} className="space-y-5">
        {error ? (
          <Alert title="Couldn't sign you in">{error}</Alert>
        ) : (
          params.get("next") && (
            <Alert tone="info" title="Please sign in to continue">
              You need an account for this page. It only takes a moment.
            </Alert>
          )
        )}
        <div>
          <label htmlFor="identifier" className="label">
            Phone, email or username
          </label>
          <input id="identifier" required autoComplete="username" value={identifier} onChange={(e) => setIdentifier(e.target.value)} className="input" />
        </div>
        <div>
          <label htmlFor="password" className="label">
            Password
          </label>
          <PasswordInput id="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </div>
        <button disabled={busy} className="btn-dark h-12 w-full">
          {busy ? <Spinner /> : "Sign in"}
        </button>
      </form>
      <p className="mt-8 text-center text-sm text-muted">
        New to MANOR?{" "}
        <Link to={`/register${params.get("next") ? `?next=${params.get("next")}` : ""}`} className="font-semibold text-ink underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}

export function Register() {
  useTitle("Create account");
  const { register, user } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ first_name: "", last_name: "", email: "", phone: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const next = params.get("next") || "/account";

  if (user) return <Navigate to={next} replace />;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await register(form);
      toast("Welcome to MANOR! Your account is ready.");
      navigate(next, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const f = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) });

  return (
    <AuthShell title="Create account" subtitle="Join for early access to new drops and members-only offers.">
      <GoogleButton />
      <Divider />
      <form onSubmit={submit} className="space-y-5">
        {error && <Alert title="Couldn't create your account">{error}</Alert>}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="first_name" className="label">
              First name
            </label>
            <input id="first_name" required autoComplete="given-name" className="input" {...f("first_name")} />
          </div>
          <div>
            <label htmlFor="last_name" className="label">
              Last name
            </label>
            <input id="last_name" autoComplete="family-name" className="input" {...f("last_name")} />
          </div>
        </div>
        <div>
          <label htmlFor="r-email" className="label">
            Email
          </label>
          <input id="r-email" type="email" required autoComplete="email" className="input" {...f("email")} />
        </div>
        <div>
          <label htmlFor="r-phone" className="label">
            Mobile number
          </label>
          <input id="r-phone" type="tel" required autoComplete="tel" placeholder="01XXXXXXXXX" className="input" {...f("phone")} />
        </div>
        <div>
          <label htmlFor="r-password" className="label">
            Password
          </label>
          <PasswordInput id="r-password" autoComplete="new-password" {...f("password")} />
          <p className="mt-1.5 text-xs text-muted">At least 8 characters, not only numbers.</p>
        </div>
        <button disabled={busy} className="btn-dark h-12 w-full">
          {busy ? <Spinner /> : "Create account"}
        </button>
      </form>
      <p className="mt-8 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link to="/login" className="font-semibold text-ink underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}

export function AuthCallback() {
  const [params] = useSearchParams();
  const { loginWithTokens } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  useEffect(() => {
    const access = params.get("access");
    const refresh = params.get("refresh");
    if (!access) {
      navigate("/login?error=google_failed", { replace: true });
      return;
    }
    loginWithTokens(access, refresh).then((u) => {
      if (u) {
        toast(`Welcome, ${u.first_name || u.username}!`);
        navigate(u.is_staff ? "/dashboard" : "/account", { replace: true });
      } else navigate("/login?error=google_failed", { replace: true });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Spinner className="h-6 w-6" />
    </div>
  );
}
