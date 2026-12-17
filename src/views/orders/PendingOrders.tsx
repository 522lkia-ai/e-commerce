import OrderList from "./shared/OrderList";

export default function PendingOrders() {
  return (
    <OrderList
      page="pending" current="pendingOrders" title="Pending Orders" icon="ti-clock"
      description="Orders held back by a missing payment or an unverified cash-on-delivery request. Collect the payment or verify by phone to release them."
    />
  );
}
