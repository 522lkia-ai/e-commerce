import OrderList from "./shared/OrderList";

export default function Orders() {
  return (
    <OrderList
      page="orders" current="orders" title="All Orders" icon="ti-shopping-cart" add
      description="Every order across the website, the app and your counters. Filter by status, accept new orders, ship them and handle cancellations and returns in one place."
    />
  );
}
