"use no memo";
import { ListPage } from "@/components/shop";
import type { RouteKey } from "@/routes/all_routes";
import type { Order } from "@/core/data/shop";
import { listConfig } from "./listConfig";

interface Props {
  page: string;
  current: RouteKey;
  title: string;
  description: string;
  icon: string;
  /** The original only shows "Create order" on All Orders and New. */
  add?: boolean;
}

/** One of the eight order list pages: the shared config plus the page's hero. */
export default function OrderList({ page, current, title, description, icon, add = false }: Props) {
  const cfg = listConfig(page);
  return (
    <div className={`space-y-5 ${add ? "" : "[&_#add-btn]:hidden"}`}>
      <ListPage<Order> group="orders" current={current} title={title} description={description} icon={icon} groupTo="orders" {...cfg} />
    </div>
  );
}
