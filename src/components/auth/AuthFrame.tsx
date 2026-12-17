import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";
import { all_routes } from "@/routes/all_routes";
import { image_path } from "@/environment";
import { useAppDispatch } from "@/redux/hooks";
import { toggleTheme } from "@/redux/slices/layoutSlice";
import Sparkline from "@/components/charts/Sparkline";

const BULLETS = [
  { icon: "ti-bolt", title: "Lightning-fast POS", text: "Ring up sales in seconds, online or at the counter." },
  { icon: "ti-building-warehouse", title: "Live inventory", text: "Stock stays in sync across every outlet." },
  { icon: "ti-shield-check", title: "Secure by design", text: "Role-based access and a full audit trail." },
];
const AVATARS = [
  { initials: "GM", color: "#c98a1b" },
  { initials: "SG", color: "#4f9a6a" },
  { initials: "MT", color: "#4f86b5" },
];
const STATS = [
  ["2,400+", "Active stores"],
  ["99.98%", "Uptime"],
  ["4.9 ★", "Merchant rating"],
];

const LogoOnDark = () => (
  <Link to={all_routes.index} className="flex items-center" aria-label="Dreams POS home">
    <span className="brand-word on-dark flex h-9"><img src={`${image_path}/logo-white.png`} alt="" /></span>
  </Link>
);

function DefaultArt() {
  return (
    <aside className="auth-art hidden flex-col justify-between p-10 lg:flex xl:p-14" aria-hidden="true">
      <LogoOnDark />
      <div className="max-w-md">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-cyan-200/80">E-commerce POS admin</p>
        <h2 className="mt-3 text-4xl font-extrabold leading-[1.1] tracking-tight">
          Run every sale from{" "}
          <span className="bg-gradient-to-r from-amber-200 to-amber-400 bg-clip-text text-transparent">one beautiful place.</span>
        </h2>
        <ul className="mt-8 space-y-3">
          {BULLETS.map((b) => (
            <li key={b.title} className="auth-glass flex items-center gap-3.5 p-3.5">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 text-lg text-cyan-200"><i className={`ti ${b.icon}`} /></span>
              <div><p className="text-sm font-bold">{b.title}</p><p className="text-xs text-white/60">{b.text}</p></div>
            </li>
          ))}
        </ul>
      </div>
      <div className="auth-glass flex items-center gap-4 p-4">
        <div className="flex -space-x-2">
          {AVATARS.map((a) => (
            <span key={a.initials} className="grid size-9 place-items-center rounded-full text-[11px] font-bold text-white ring-2 ring-[#0d1b26]" style={{ background: a.color }}>{a.initials}</span>
          ))}
        </div>
        <p className="text-xs text-white/70"><b className="text-white">2,400+ stores</b> trust Dreams POS to run their day.</p>
      </div>
    </aside>
  );
}

const sparkStyle = { "--t": "#e8a93a", "--surface": "#13202e" } as CSSProperties;

/** Login gets a richer stage: floating live-dashboard cards on the art panel. */
function LoginArt() {
  return (
    <aside className="auth-art hidden flex-col justify-between p-10 lg:flex xl:p-14" aria-hidden="true">
      <div className="flex items-center justify-between">
        <LogoOnDark />
        <span className="auth-glass flex items-center gap-2 !rounded-full px-3 py-1.5 text-[11px] font-semibold"><span className="live-dot" />All systems operational</span>
      </div>
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-cyan-200/80">Welcome to the control room</p>
        <h2 className="mt-3 max-w-lg text-4xl font-extrabold leading-[1.08] tracking-tight xl:text-5xl">
          Every sale, <span className="bg-gradient-to-r from-amber-200 to-amber-400 bg-clip-text text-transparent">in sync.</span>
        </h2>
        <p className="mt-3 max-w-md text-sm text-white/65">Orders, stock and customers across all your outlets, live in one place.</p>
        <div className="relative mt-10 h-[19rem] max-w-xl">
          <div className="float-card auth-glass left-0 top-0 w-[22rem] p-5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-white/60">Today's revenue</p>
              <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[11px] font-bold text-emerald-300">▲ 12.6%</span>
            </div>
            <div className="mt-2 flex items-end justify-between gap-4">
              <p className="text-3xl font-extrabold tabular-nums tracking-tight">₹1,42,860</p>
              <Sparkline values={[12, 15, 13, 18, 17, 22, 21, 27, 30]} style={sparkStyle} />
            </div>
          </div>
          <div className="float-card b auth-glass right-0 top-[6.2rem] flex w-[17rem] items-center gap-3 p-3.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-cyan-400/15 text-lg text-cyan-200"><i className="ti ti-shopping-cart" /></span>
            <div className="min-w-0"><p className="text-xs font-bold">New order #1048</p><p className="truncate text-[11px] text-white/60">₹3,499 · Online Store · just now</p></div>
          </div>
          <div className="float-card c auth-glass bottom-[-0.6rem] left-10 flex w-[18rem] items-center gap-3 p-3.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-400/15 text-lg text-amber-300"><i className="ti ti-alert-triangle" /></span>
            <div className="min-w-0"><p className="text-xs font-bold">Low stock alert</p><p className="truncate text-[11px] text-white/60">Wireless Mouse · 3 units left</p></div>
          </div>
        </div>
      </div>
      <dl className="grid max-w-xl grid-cols-3 gap-4 border-t border-white/10 pt-6">
        {STATS.map(([value, label]) => (
          <div key={label}><dd className="text-xl font-extrabold">{value}</dd><dt className="text-[11px] text-white/55">{label}</dt></div>
        ))}
      </dl>
    </aside>
  );
}

interface AuthFrameProps {
  variant?: "default" | "login";
  children: ReactNode;
}

/** Split auth screen: dark art panel on the left, themed card on the right. */
export default function AuthFrame({ variant = "default", children }: AuthFrameProps) {
  const dispatch = useAppDispatch();
  const login = variant === "login";

  return (
    <div id="auth">
      <div className={`grid min-h-screen ${login ? "lg:grid-cols-[1.1fr_1fr]" : "lg:grid-cols-[1.05fr_1fr]"}`}>
        {login ? <LoginArt /> : <DefaultArt />}
        <main className="relative grid place-items-center overflow-hidden p-5 sm:p-8">
          <span className="welcome-orb" aria-hidden="true" />
          <button type="button" className="hdr-btn absolute right-4 top-4 z-10" aria-label="Toggle theme" onClick={() => dispatch(toggleTheme())}>
            <i className="ti ti-sun text-lg dark:hidden" /><i className="ti ti-moon hidden text-lg dark:block" />
          </button>
          <Link to={all_routes.index} className="absolute left-5 top-5 z-10 flex items-center lg:hidden" aria-label="Dreams POS home">
            <span className="brand-word flex h-8">
              <img className="logo-for-light" src={`${image_path}/logo.png`} alt="" />
              <img className="logo-for-dark" src={`${image_path}/logo-white.png`} alt="" />
            </span>
          </Link>
          {login ? (
            <div className="w-full max-w-[26rem]">
              <div className="auth-card rise relative p-6 sm:p-8">
                <span className="auth-card-top" aria-hidden="true" />
                {children}
              </div>
              <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-muted">
                <i className="ti ti-shield-check text-emerald-600" />Protected with 256-bit encryption · v1.0
              </p>
            </div>
          ) : (
            <div className="auth-card rise relative z-[1] w-full max-w-[26rem] p-6 sm:p-8">{children}</div>
          )}
        </main>
      </div>
    </div>
  );
}
