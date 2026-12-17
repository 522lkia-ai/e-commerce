import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import { all_routes } from "@/routes/all_routes";
import { image_path } from "@/environment";
import { createLinks, quickJump, unreadCountOf } from "@/utils/headerData";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { setSidebarOpen, toggleTheme } from "@/redux/slices/layoutSlice";
import { useDismiss } from "@/hooks/useDismiss";
import NotificationsMenu, { type NotifTab } from "./NotificationsMenu";
import ProfileMenu from "./ProfileMenu";

type MenuId = "create" | "notif" | "profile";

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

export default function CommonHeader() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const [menu, setMenu] = useState<MenuId | null>(null);
  const [searching, setSearching] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

  const [readIds, setReadIds] = useState<ReadonlySet<string>>(() => new Set());
  const [notifTab, setNotifTab] = useState<NotifTab>("all");
  const markRead = (ids: string[]) => setReadIds((r) => new Set([...r, ...ids]));

  const closeMenu = useCallback(() => setMenu(null), []);
  useDismiss(rootRef, menu !== null, closeMenu);
  // clicks inside a menu keep it open, except on links (they navigate away)
  const closeOnLink = (e: MouseEvent<HTMLElement>) => {
    if ((e.target as Element).closest("a[href]")) closeMenu();
  };

  // Ctrl/Cmd+K or "/" jumps to search unless the user is already typing somewhere
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      const typing = !!el && (el.matches("input, textarea, select") || (el as HTMLElement).isContentEditable);
      const input = searchRef.current;
      if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") || (e.key === "/" && !typing)) {
        e.preventDefault();
        // below sm the field is hidden until the overlay is opened
        if (input && input.offsetParent === null) setSearching(true);
        input?.focus();
        input?.select();
      } else if (e.key === "Escape" && document.activeElement === input) {
        setSearching(false);
        input?.blur();
      } else if (e.key === "Escape") {
        // the open menu closes (useDismiss) and its button takes focus back, as the original
        rootRef.current?.querySelector<HTMLElement>('[aria-haspopup][aria-expanded="true"]')?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // below sm the field only shows once the overlay is open, so focus it after that render
  useEffect(() => {
    if (searching) searchRef.current?.focus();
  }, [searching]);

  const toggle = (id: MenuId) => setMenu((m) => (m === id ? null : id));
  const unread = unreadCountOf(readIds);

  return (
    <header
      ref={rootRef as never}
      className={`hdr sticky top-3 z-20 mx-3 flex h-16 items-center gap-3 rounded-2xl border border-line bg-surface/70 px-4 shadow-lg shadow-black/5 backdrop-blur-xl lg:mx-5 lg:px-5 ${searching ? "searching" : ""}`}
    >
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 -bottom-px h-px bg-gradient-to-r from-transparent via-primary-light/50 to-transparent" />

      <button type="button" className="hdr-btn lg:hidden" aria-label="Open menu" onClick={() => dispatch(setSidebarOpen(true))}>
        <i className="ti ti-menu-2 text-xl" />
      </button>
      <Link to={all_routes.index} className="shrink-0 lg:hidden" aria-label="Dreams POS home">
        <span className="brand-mark flex h-8"><img src={`${image_path}/logo-small.svg`} alt="" /></span>
      </Link>

      <div className="search-wrap flex-1 sm:min-w-[14rem] sm:max-w-[18rem] lg:max-w-[24rem] xl:max-w-[28rem]">
        <div className="search-field relative">
          <label htmlFor="global-search" className="sr-only">Search products, orders, customers</label>
          <i className="ti ti-search pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted transition-colors [.search-wrap:focus-within_&]:text-primary-light" />
          <input
            id="global-search"
            ref={searchRef}
            type="search"
            autoComplete="off"
            placeholder="Search products, orders, customers..."
            className="w-full rounded-full border-line bg-surface/70 py-2.5 pl-10 pr-16 text-sm text-ink placeholder:text-muted transition focus:border-primary-light focus:ring-primary-light"
          />
          <kbd data-search-kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-line bg-surface-2 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-muted md:block">
            {isMac ? <><span>⌘</span><span>K</span></> : <><span>Ctrl</span><span>K</span></>}
          </kbd>
        </div>
        <button type="button" className="search-cancel shrink-0 text-sm font-semibold text-muted transition hover:text-ink" onClick={() => { setSearching(false); searchRef.current?.blur(); }}>
          Cancel
        </button>
        <div className="search-panel">
          <p className="nav-label !pt-1">Quick jump</p>
          {quickJump.map((q) => (
            <Link key={q.label} to={all_routes[q.routeKey]} className={`nav-link ${q.tone}`}>
              <span className="nav-ico"><i className={`ti ${q.icon}`} /></span>
              {q.label}
              <span className="ml-auto text-[11px] font-normal text-muted">{q.hint}</span>
            </Link>
          ))}
        </div>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <button type="button" className="hdr-btn sm:hidden" aria-label="Search" onClick={() => { setSearching(true); searchRef.current?.focus(); }}>
          <i className="ti ti-search text-lg" />
        </button>

        <div className="relative hidden md:block">
          <button
            type="button"
            aria-expanded={menu === "create"}
            aria-haspopup="true"
            aria-controls="create-menu"
            className="btn-primary !rounded-xl !px-3 !py-2 font-bold shadow-lg shadow-primary/25 hover:-translate-y-px"
            onClick={() => toggle("create")}
          >
            <i className="ti ti-plus" />Create<i className="ti ti-chevron-down text-[10px]" />
          </button>
          {menu === "create" && (
            <div id="create-menu" className="menu-panel w-52" onClick={closeMenu}>
              <div className="space-y-0.5 p-2">
                {createLinks.map((c) => (
                  <Link key={c.label} to={all_routes[c.routeKey]} className={`nav-link ${c.tone}`}>
                    <span className="nav-ico"><i className={`ti ${c.icon}`} /></span>{c.label}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        <Link to={all_routes.faqs} className="hdr-btn hidden sm:grid" aria-label="Help center" title="Help center">
          <i className="ti ti-help text-lg" />
        </Link>

        <button type="button" className="hdr-btn max-[359px]:hidden" aria-label="Toggle theme" onClick={() => dispatch(toggleTheme())}>
          <i className="ti ti-sun text-lg dark:hidden" /><i className="ti ti-moon hidden text-lg dark:block" />
        </button>

        <div className="relative">
          <button
            type="button"
            aria-expanded={menu === "notif"}
            aria-haspopup="true"
            aria-controls="notif-menu"
            className="hdr-btn"
            aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
            onClick={() => toggle("notif")}
          >
            <i className="ti ti-bell text-lg" />
            <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-bold leading-none text-white ring-2 ring-page" hidden={!unread}>{unread}</span>
          </button>
          {menu === "notif" && (
            <div onClick={closeOnLink}>
              <NotificationsMenu read={readIds} onRead={markRead} tab={notifTab} onTab={setNotifTab} />
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            aria-expanded={menu === "profile"}
            aria-haspopup="true"
            aria-controls="profile-menu"
            className="pm-trigger"
            aria-label="Account menu"
            onClick={() => toggle("profile")}
          >
            <span className="pm-avatar">
              <img src={`${image_path}/avatar/avatar-01.jpg`} alt="" />
              <span className="pm-online" aria-hidden="true" />
            </span>
            <span className="hidden text-left lg:block">
              <span className="block whitespace-nowrap text-xs font-semibold leading-tight text-ink">{user?.name}</span>
              <span className="block whitespace-nowrap text-[11px] leading-tight text-muted">{user?.role}</span>
            </span>
            <i className="ti ti-chevron-down hidden text-xs text-muted lg:block" />
          </button>
          {menu === "profile" && (
            <div onClick={closeOnLink}>
              <ProfileMenu />
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
