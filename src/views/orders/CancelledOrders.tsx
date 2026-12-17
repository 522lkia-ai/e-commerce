import OrderList from "./shared/OrderList";

export default function CancelledOrders() {
  return (
    <OrderList
      page="cancelled" current="cancelledOrders" title="Cancelled Orders" icon="ti-circle-x"
      description="Orders that did not go through, with the reason and the refund status. Reopen the ones that can still be saved."
    />
  );
}
