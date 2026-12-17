import OrderList from "./shared/OrderList";

export default function ProcessingOrders() {
  return (
    <OrderList
      page="processing" current="processingOrders" title="Processing Orders" icon="ti-box"
      description="Accepted orders being picked, packed and handed to a courier. Move each one through the packing stages, then ship it."
    />
  );
}
