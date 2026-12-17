import OrderList from "./shared/OrderList";

export default function ReturnedOrders() {
  return (
    <OrderList
      page="returned" current="returnedOrders" title="Returned Orders" icon="ti-arrow-back-up"
      description="Goods that came back. Check their condition, restock what can be resold and approve the refund."
    />
  );
}
