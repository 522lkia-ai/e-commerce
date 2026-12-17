import OrderList from "./shared/OrderList";

export default function ShippedOrders() {
  return (
    <OrderList
      page="shipped" current="shippedOrders" title="Shipped Orders" icon="ti-truck-delivery"
      description="Parcels on the road. Watch for delays, follow the courier’s tracking and mark orders delivered when they arrive."
    />
  );
}
