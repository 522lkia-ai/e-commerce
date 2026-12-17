import OrderList from "./shared/OrderList";

export default function DeliveredOrders() {
  return (
    <OrderList
      page="delivered" current="deliveredOrders" title="Delivered Orders" icon="ti-circle-check"
      description="Completed orders, from online deliveries to counter sales. Open an order to print its invoice or log a return."
    />
  );
}
