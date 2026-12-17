import OrderList from "./shared/OrderList";

export default function NewOrders() {
  return (
    <OrderList
      page="new" current="newOrders" title="New Orders" icon="ti-shopping-cart-plus" add
      description="Fresh orders waiting for you. Accept them to start fulfilment, or cancel the ones you cannot serve."
    />
  );
}
