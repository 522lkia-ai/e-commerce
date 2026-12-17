import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useLocation } from "react-router-dom";
import { all_routes } from "@/routes/all_routes";
import { railMenu, outlets } from "@/utils/sidebarMenu";
import { image_path } from "@/environment";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { setOutlet, setSidebarOpen } from "@/redux/slices/layoutSlice";

const DESKTOP = "(min-width: 1024px)";

/** Scrolls `list` so `item` sits in its vertical centre (rail on load / click, flyout on open), as the original. */
function centerIn(list: Element | null | undefined, item: Element | null | undefined, smooth: boolean) {
  if (!list || !item || list.scrollHeight <= list.clientHeight) return;
  const lr = list.getBoundingClientRect(), ir = item.getBoundingClientRect();
  const top = list.scrollTop + (ir.top - lr.top) - (list.clientHeight - ir.height) / 2;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  list.scrollTo({ top: Math.max(0, top), behavior: smooth && !reduce ? "smooth" : "auto" });
}

export default function CommonSidebar() {
  const dispatch = useAppDispatch();
  const { sidebarOpen, outlet } = useAppSelector((s) => s.layout);
  const { pathname } = useLocation();
  const [openId, setOpenId] = useState<string | null>(null);
  const [flyTop, setFlyTop] = useState(12);
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia(DESKTOP).matches);
  const flyRef = useRef<HTMLDivElement | null>(null);
  const railRef = useRef<HTMLElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const flyBtnRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const mq = window.matchMedia(DESKTOP);
    const onChange = () => {
      setIsDesktop(mq.matches);
      dispatch(setSidebarOpen(false));
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [dispatch]);

  const closeFly = useCallback(() => setOpenId(null), []);

  // one flyout at a time: outside click, Escape and route changes close it
  useEffect(() => {
    if (!openId) return;
    const onClick = (e: MouseEvent) => {
      const target = e.target as Element;
      if (flyRef.current?.contains(target) && !target.closest("a[href]")) return;
      if (target.closest("[data-rail-toggle]")) return;
      closeFly();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      closeFly();
      flyBtnRef.current?.focus();
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [openId, closeFly]);

  // the drawer closes on navigation (below lg)
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpenId(null);
    dispatch(setSidebarOpen(false));
  }

  // the drawer (below lg): Escape closes it and focus goes back to the menu button; opening it focuses the first rail item
  useEffect(() => {
    if (!sidebarOpen || isDesktop) return;
    railRef.current?.querySelector<HTMLElement>(".rail-item")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector(".rail-fly")) return;
      dispatch(setSidebarOpen(false));
      document.querySelector<HTMLElement>(".hdr [aria-label='Open menu']")?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [sidebarOpen, isDesktop, dispatch]);

  // flyout opens level with its rail item, kept inside the viewport; the current page's link is centred in its list
  useLayoutEffect(() => {
    const panel = flyRef.current, btn = flyBtnRef.current;
    if (!openId || !panel || !btn) return;
    const r = btn.getBoundingClientRect();
    panel.style.top = `${Math.max(12, Math.min(r.top - 6, window.innerHeight - panel.offsetHeight - 12))}px`;
    centerIn(panel.querySelector(".rail-fly-links"), panel.querySelector(".rail-link.is-active"), false);
  }, [openId]);

  // the page opens with its section centred in the rail
  useLayoutEffect(() => {
    const nav = navRef.current;
    const cur = nav?.querySelector(".rail-item.is-current");
    centerIn(nav, cur?.closest("li") ?? cur, false);
  }, [pathname]);

  useEffect(() => {
    document.body.classList.toggle("overflow-hidden", sidebarOpen && !isDesktop);
    return () => document.body.classList.remove("overflow-hidden");
  }, [sidebarOpen, isDesktop]);

  const toggleFly = (id: string, el: HTMLElement) => {
    // the clicked item glides to the middle of the rail
    if (navRef.current?.contains(el)) centerIn(navRef.current, el.closest("li") ?? el, true);
    if (openId === id) return closeFly();
    const r = el.getBoundingClientRect();
    flyBtnRef.current = el;
    setFlyTop(Math.max(12, Math.min(r.top - 6, window.innerHeight - 420)));
    setOpenId(id);
  };

  const ownerOf = (item: (typeof railMenu)[number]) =>
    item.routeKey ? all_routes[item.routeKey] === pathname : item.flyout?.links.some((l) => all_routes[l.routeKey] === pathname);

  const closeDrawer = () => {
    dispatch(setSidebarOpen(false));
    document.querySelector<HTMLElement>(".hdr [aria-label='Open menu']")?.focus();
  };

  return (
    <>
      <div
        id="sidebar-overlay"
        onClick={closeDrawer}
        className={`fixed inset-0 z-30 bg-black/50 backdrop-blur-sm lg:hidden ${sidebarOpen ? "" : "hidden"}`}
      />
      <aside
        id="sidebar"
        ref={railRef}
        className={`rail ${sidebarOpen ? "is-open" : ""}`}
        aria-label="Sidebar"
        inert={!sidebarOpen && !isDesktop}
      >
        <Link to={all_routes.index} className="rail-logo" aria-label="Dreams POS home">
          <img src={`${image_path}/logo-small.svg`} alt="" />
        </Link>
        <button type="button" onClick={closeDrawer} className="rail-close" aria-label="Close menu">
          <i className="ti ti-x" />
        </button>

        <nav id="sidebar-nav" ref={navRef} aria-label="Main navigation" className="rail-nav no-scrollbar">
          <ul className="rail-list">
            {railMenu.map((item) => {
              const current = ownerOf(item);
              const inner = (
                <>
                  <span className="rail-ico"><i className={`ti ${item.icon}`} /></span>
                  <span className="rail-label">{item.label}</span>
                  {item.badge && <span className="rail-badge" aria-label={`${item.badge} new`}>{item.badge}</span>}
                </>
              );
              return (
                <li key={item.id}>
                  {item.routeKey ? (
                    <Link
                      to={all_routes[item.routeKey]}
                      className={`rail-item ${current ? "is-current" : ""}`}
                      aria-current={current ? "page" : undefined}
                      title={item.title}
                    >
                      {inner}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      data-rail-toggle={item.id}
                      className={`rail-item ${current ? "is-current" : ""}`}
                      aria-expanded={openId === item.id}
                      aria-controls={`fly-${item.id}`}
                      title={item.title}
                      onClick={(e) => toggleFly(item.id, e.currentTarget)}
                    >
                      {inner}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="rail-foot">
          <button
            type="button"
            data-rail-toggle="outlet"
            className="rail-item"
            aria-expanded={openId === "outlet"}
            aria-controls="fly-outlet"
            title="Switch outlet"
            onClick={(e) => toggleFly("outlet", e.currentTarget)}
          >
            <span className="rail-ico"><i className="ti ti-map-pin" /></span>
            <span className="rail-label">Outlet</span>
          </button>
          <Link to={all_routes.adminUsers} className="rail-avatar" title="Admin · Store Manager">
            <img src={`${image_path}/avatar/avatar-01.jpg`} alt="Admin" />
            <span className="rail-online" aria-hidden="true" />
          </Link>
        </div>
      </aside>

      {railMenu.map((item) =>
        item.flyout && openId === item.id ? (
          <div
            key={item.id}
            id={`fly-${item.id}`}
            ref={flyRef}
            className="rail-fly"
            role="dialog"
            aria-label={item.flyout.title}
            style={{ top: flyTop } as CSSProperties}
          >
            <div className="rail-fly-head">
              <span className="rail-fly-ico"><i className={`ti ${item.icon}`} /></span>
              <div className="min-w-0">
                <p className="rail-fly-title">{item.flyout.title}</p>
                <p className="rail-fly-desc">{item.flyout.description}</p>
              </div>
            </div>
            <nav className="rail-fly-links" aria-label={item.flyout.title}>
              {item.flyout.links.map((l) => {
                const active = all_routes[l.routeKey] === pathname;
                return (
                  <Link
                    key={l.routeKey}
                    to={all_routes[l.routeKey]}
                    className={`rail-link ${active ? "is-active" : ""}`}
                    aria-current={active ? "page" : undefined}
                  >
                    {l.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        ) : null,
      )}

      {openId === "outlet" && (
        <div
          id="fly-outlet"
          ref={flyRef}
          className="rail-fly"
          role="dialog"
          aria-label="Switch outlet"
          style={{ top: flyTop } as CSSProperties}
        >
          <div className="rail-fly-head">
            <span className="rail-fly-ico"><i className="ti ti-map-pin" /></span>
            <div className="min-w-0">
              <p className="rail-fly-title">Active outlet</p>
              <p className="rail-fly-desc">Data on every page follows this outlet</p>
            </div>
          </div>
          <div className="rail-fly-links" role="group" aria-label="Outlets">
            {outlets.map((o) => (
              <button
                key={o}
                type="button"
                className={`rail-link ${o === outlet ? "is-active" : ""}`}
                aria-pressed={o === outlet}
                onClick={() => dispatch(setOutlet(o))}
              >
                {o}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
