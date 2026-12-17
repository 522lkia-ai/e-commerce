import { Link } from "react-router-dom";
import { all_routes } from "@/routes/all_routes";
import { image_path } from "@/environment";
import { isUnread, notifications, unreadCountOf, type NotificationItem } from "@/utils/headerData";

export type NotifTab = "all" | "unread";

function Item({ n, unread, onOpen }: { n: NotificationItem; unread: boolean; onOpen: () => void }) {
  return (
    <li className="ntf-item" data-unread={unread ? "" : undefined}>
      <span className={`ntf-media ${n.round ? "is-round" : ""}`}>
        {n.image ? (
          <>
            <img src={`${image_path}/${n.image}`} alt="" />
            <span className={`ntf-badge ${n.tone}`}><i className={`ti ${n.badgeIcon}`} /></span>
          </>
        ) : (
          <span className={`ntf-ico ${n.tone}`}><i className={`ti ${n.icon}`} /></span>
        )}
      </span>
      <div className="ntf-body">
        <Link to={all_routes[n.routeKey]} className="ntf-title ntf-link" onClick={onOpen}>
          <b>{n.title}</b>
          {n.rest}
          {n.stars && <span className="ntf-stars" aria-label="5 out of 5 stars">★★★★★</span>}
        </Link>
        {n.desc && <p className="ntf-desc">{n.desc}</p>}
        {n.quote && <p className="ntf-quote">{n.quote}</p>}
        {n.stock && (
          <div className="ntf-stock">
            <span className="ntf-bar"><i style={{ width: `${n.stock.percent}%` }} /></span>
            <span><b>{n.stock.text.split(" · ")[0]}</b> · {n.stock.text.split(" · ")[1]}</span>
          </div>
        )}
        <p className="ntf-meta">
          <i className="ti ti-clock" />
          {n.meta}
          {n.source && (<><span>·</span>{n.source}</>)}
        </p>
      </div>
    </li>
  );
}

interface Props {
  read: ReadonlySet<string>;
  onRead: (ids: string[]) => void;
  tab: NotifTab;
  onTab: (tab: NotifTab) => void;
}

/* As the original: All / Unread tabs, "Mark all read", and opening an item marks it read.
   The "N new" chip and "Mark all read" hide once nothing is unread. State lives in CommonHeader so it survives closing the menu. */
export default function NotificationsMenu({ read, onRead, tab, onTab }: Props) {
  const unreadCount = unreadCountOf(read);
  const visible = notifications.filter((n) => tab === "all" || isUnread(n, read));
  const groups = (["Today", "Earlier"] as const).map((day) => ({ day, items: visible.filter((n) => n.day === day) }));

  return (
    <div id="notif-menu" className="menu-panel ntf-panel max-sm:fixed max-sm:right-4 max-sm:top-[4.5rem]">
      <div className="ntf-head">
        <div className="flex items-center gap-2">
          <p className="text-[15px] font-extrabold tracking-tight text-ink">Notifications</p>
          <span className="ntf-count" hidden={!unreadCount}><b>{unreadCount}</b>&nbsp;new</span>
          <button
            type="button"
            className="ntf-mark ml-auto"
            hidden={!unreadCount}
            onClick={() => onRead(notifications.map((n) => n.id))}
          >
            <i className="ti ti-checks" />Mark all read
          </button>
        </div>
        <div className="ntf-tabs" role="tablist" aria-label="Filter notifications">
          <button type="button" role="tab" className="ntf-tab" aria-selected={tab === "all"} onClick={() => onTab("all")}>
            All <b>{notifications.length}</b>
          </button>
          <button type="button" role="tab" className="ntf-tab" aria-selected={tab === "unread"} onClick={() => onTab("unread")}>
            Unread <b>{unreadCount}</b>
          </button>
        </div>
      </div>

      <div className="ntf-list">
        {groups.map(
          (g) =>
            g.items.length > 0 && (
              <div className="ntf-group" key={g.day}>
                <p className="ntf-day">{g.day}</p>
                <ul>{g.items.map((n) => <Item key={n.id} n={n} unread={isUnread(n, read)} onOpen={() => onRead([n.id])} />)}</ul>
              </div>
            ),
        )}
        {visible.length === 0 && (
          <div className="ntf-empty">
            <span className="ntf-empty-ico"><i className="ti ti-checks" /></span>
            <p className="text-sm font-bold text-ink">You're all caught up</p>
            <p className="text-xs text-muted">New orders, stock alerts and payments will show up here.</p>
          </div>
        )}
      </div>

      <div className="ntf-foot">
        <Link to={all_routes.notifications} className="ntf-all">
          View all notifications<i className="ti ti-arrow-right" />
        </Link>
        <Link to={all_routes.generalSettings} className="ntf-cog" aria-label="Notification settings" title="Notification settings">
          <i className="ti ti-settings" />
        </Link>
      </div>
    </div>
  );
}
