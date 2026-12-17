import { Link } from "react-router-dom";
import { all_routes } from "@/routes/all_routes";
import { image_path } from "@/environment";
import { profileAccount, profileHelp, type ProfileItem } from "@/utils/headerData";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { toggleTheme } from "@/redux/slices/layoutSlice";
import { signedOut } from "@/redux/slices/authSlice";
import { clearSession } from "@/core/auth/authStorage";

function Row({ item }: { item: ProfileItem }) {
  return (
    <Link to={all_routes[item.routeKey]} className={`pm-item ${item.tone}`}>
      <span className="pm-ico"><i className={`ti ${item.icon}`} /></span>
      <span className="pm-txt"><b>{item.label}</b><small>{item.hint}</small></span>
      <i className="ti ti-chevron-right pm-go" />
    </Link>
  );
}

export default function ProfileMenu() {
  const dispatch = useAppDispatch();
  const theme = useAppSelector((s) => s.layout.theme);
  const user = useAppSelector((s) => s.auth.user);

  return (
    <div id="profile-menu" className="menu-panel pm-panel">
      <div className="pm-head">
        <span className="pm-avatar pm-avatar-lg">
          <img src={`${image_path}/avatar/avatar-01.jpg`} alt={user?.name ?? "Admin"} />
          <span className="pm-online" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 truncate text-[15px] font-extrabold tracking-tight text-ink">
            {user?.name}
            <span className="pm-role"><i className="ti ti-rosette-discount-check" />{user?.role}</span>
          </p>
          <p className="truncate text-xs text-muted">{user?.email}</p>
          <p className="mt-1 flex items-center gap-1 truncate text-[11px] text-muted">
            <i className="ti ti-map-pin text-primary-light" />Main Store · Downtown
          </p>
        </div>
      </div>
      <dl className="pm-stats">
        <div><dt>Orders</dt><dd>186</dd></div>
        <div><dt>Sales</dt><dd>₹1.43L</dd></div>
        <div><dt>Shift</dt><dd>6h 20m</dd></div>
      </dl>

      <nav className="pm-group" aria-label="Account">
        <p className="pm-label">Account</p>
        {profileAccount.map((i) => <Row key={i.label} item={i} />)}
      </nav>

      <div className="pm-group">
        <p className="pm-label">Preferences</p>
        <button
          type="button"
          role="switch"
          aria-checked={theme === "dark"}
          className="pm-item tone-clay"
          onClick={() => dispatch(toggleTheme())}
        >
          <span className="pm-ico"><i className="ti ti-moon" /></span>
          <span className="pm-txt"><b>Dark mode</b><small>Easier on the eyes at night</small></span>
          <span className="pm-switch" aria-hidden="true" />
        </button>
        <Row item={{ label: "Integrations", hint: "Payments, couriers and apps", tone: "tone-sky", icon: "ti-plug-connected", routeKey: "integrations" }} />
        <div className="pm-item pm-static tone-gold">
          <span className="pm-ico"><i className="ti ti-keyboard" /></span>
          <span className="pm-txt"><b>Quick search</b><small>Jump to any page or record</small></span>
          <kbd className="pm-kbd">Ctrl K</kbd>
        </div>
      </div>

      <nav className="pm-group" aria-label="Help">
        <p className="pm-label">Help</p>
        {profileHelp.map((i) => <Row key={i.label} item={i} />)}
      </nav>

      <div className="pm-foot">
        <Link to={all_routes.lockScreen} className="pm-lock"><i className="ti ti-lock" />Lock screen</Link>
        <Link to={all_routes.login} className="pm-out" onClick={() => { clearSession(); dispatch(signedOut()); }}>
          <i className="ti ti-logout" />Sign out
        </Link>
      </div>
      <p className="pm-meta"><i className="ti ti-clock" />Last sign-in today, 9:12 am<span>·</span>Dreams POS v1.0</p>
    </div>
  );
}
