import type { ReactNode } from "react";
import { all_routes, authRouteKeys, legalRouteKeys, posRouteKeys, type RouteKey } from "./all_routes";
import { lazyRoute } from "./lazyRoute";

export interface AppRoute {
  id: string;
  path: string;
  element: ReactNode;
}

// Every route's page. Typed as a full Record so a route without a page fails the typecheck.
const pages: Record<RouteKey, ReactNode> = {
  index: lazyRoute(() => import("@/views/dashboard/Dashboard")),
  dashboardClassic: lazyRoute(() => import("@/views/dashboard/DashboardClassic")),
  salesDashboard: lazyRoute(() => import("@/views/dashboard/SalesDashboard")),
  analyticsDashboard: lazyRoute(() => import("@/views/dashboard/AnalyticsDashboard")),
  liveStoreActivity: lazyRoute(() => import("@/views/dashboard/LiveStoreActivity")),
  products: lazyRoute(() => import("@/views/catalog/Products")),
  productDetails: lazyRoute(() => import("@/views/catalog/ProductDetails")),
  addProduct: lazyRoute(() => import("@/views/catalog/AddProduct")),
  categories: lazyRoute(() => import("@/views/catalog/Categories")),
  subCategories: lazyRoute(() => import("@/views/catalog/SubCategories")),
  productAttributes: lazyRoute(() => import("@/views/catalog/ProductAttributes")),
  productVariants: lazyRoute(() => import("@/views/catalog/ProductVariants")),
  brands: lazyRoute(() => import("@/views/catalog/Brands")),
  productReviews: lazyRoute(() => import("@/views/catalog/ProductReviews")),
  inventory: lazyRoute(() => import("@/views/catalog/Inventory")),
  orders: lazyRoute(() => import("@/views/orders/Orders")),
  newOrders: lazyRoute(() => import("@/views/orders/NewOrders")),
  pendingOrders: lazyRoute(() => import("@/views/orders/PendingOrders")),
  processingOrders: lazyRoute(() => import("@/views/orders/ProcessingOrders")),
  shippedOrders: lazyRoute(() => import("@/views/orders/ShippedOrders")),
  deliveredOrders: lazyRoute(() => import("@/views/orders/DeliveredOrders")),
  cancelledOrders: lazyRoute(() => import("@/views/orders/CancelledOrders")),
  returnedOrders: lazyRoute(() => import("@/views/orders/ReturnedOrders")),
  orderDetails: lazyRoute(() => import("@/views/orders/OrderDetails")),
  customers: lazyRoute(() => import("@/views/customers/Customers")),
  customerGroups: lazyRoute(() => import("@/views/customers/CustomerGroups")),
  customerDetails: lazyRoute(() => import("@/views/customers/CustomerDetails")),
  customerReviews: lazyRoute(() => import("@/views/customers/CustomerReviews")),
  customerWishlist: lazyRoute(() => import("@/views/customers/CustomerWishlist")),
  transactions: lazyRoute(() => import("@/views/payments/Transactions")),
  paymentMethods: lazyRoute(() => import("@/views/payments/PaymentMethods")),
  refundManagement: lazyRoute(() => import("@/views/payments/RefundManagement")),
  invoices: lazyRoute(() => import("@/views/payments/Invoices")),
  taxManagement: lazyRoute(() => import("@/views/payments/TaxManagement")),
  payouts: lazyRoute(() => import("@/views/payments/Payouts")),
  shippingMethods: lazyRoute(() => import("@/views/shipping/ShippingMethods")),
  shippingZones: lazyRoute(() => import("@/views/shipping/ShippingZones")),
  deliveryPartners: lazyRoute(() => import("@/views/shipping/DeliveryPartners")),
  shipmentTracking: lazyRoute(() => import("@/views/shipping/ShipmentTracking")),
  deliveryCharges: lazyRoute(() => import("@/views/shipping/DeliveryCharges")),
  coupons: lazyRoute(() => import("@/views/marketing/Coupons")),
  discounts: lazyRoute(() => import("@/views/marketing/Discounts")),
  flashSales: lazyRoute(() => import("@/views/marketing/FlashSales")),
  campaigns: lazyRoute(() => import("@/views/marketing/Campaigns")),
  giftCards: lazyRoute(() => import("@/views/marketing/GiftCards")),
  affiliateMarketing: lazyRoute(() => import("@/views/marketing/AffiliateMarketing")),
  emailMarketing: lazyRoute(() => import("@/views/marketing/EmailMarketing")),
  salesReports: lazyRoute(() => import("@/views/reports/SalesReports")),
  revenueReports: lazyRoute(() => import("@/views/reports/RevenueReports")),
  productPerformance: lazyRoute(() => import("@/views/reports/ProductPerformance")),
  customerAnalytics: lazyRoute(() => import("@/views/reports/CustomerAnalytics")),
  inventoryReports: lazyRoute(() => import("@/views/reports/InventoryReports")),
  conversionAnalytics: lazyRoute(() => import("@/views/reports/ConversionAnalytics")),
  storeProfile: lazyRoute(() => import("@/views/store/StoreProfile")),
  storeSettings: lazyRoute(() => import("@/views/store/StoreSettings")),
  websiteBanners: lazyRoute(() => import("@/views/store/WebsiteBanners")),
  homepageSections: lazyRoute(() => import("@/views/store/HomepageSections")),
  navigationMenus: lazyRoute(() => import("@/views/store/NavigationMenus")),
  cmsPages: lazyRoute(() => import("@/views/store/CmsPages")),
  blogManagement: lazyRoute(() => import("@/views/store/BlogManagement")),
  supportTickets: lazyRoute(() => import("@/views/support/SupportTickets")),
  liveChat: lazyRoute(() => import("@/views/support/LiveChat")),
  contactMessages: lazyRoute(() => import("@/views/support/ContactMessages")),
  faqs: lazyRoute(() => import("@/views/support/Faqs")),
  notifications: lazyRoute(() => import("@/views/support/Notifications")),
  adminUsers: lazyRoute(() => import("@/views/access/AdminUsers")),
  roles: lazyRoute(() => import("@/views/access/Roles")),
  permissions: lazyRoute(() => import("@/views/access/Permissions")),
  activityLogs: lazyRoute(() => import("@/views/access/ActivityLogs")),
  auditLogs: lazyRoute(() => import("@/views/access/AuditLogs")),
  generalSettings: lazyRoute(() => import("@/views/settings/GeneralSettings")),
  paymentSettings: lazyRoute(() => import("@/views/settings/PaymentSettings")),
  shippingSettings: lazyRoute(() => import("@/views/settings/ShippingSettings")),
  taxSettings: lazyRoute(() => import("@/views/settings/TaxSettings")),
  emailSettings: lazyRoute(() => import("@/views/settings/EmailSettings")),
  seoSettings: lazyRoute(() => import("@/views/settings/SeoSettings")),
  integrations: lazyRoute(() => import("@/views/settings/Integrations")),
  systemSettings: lazyRoute(() => import("@/views/settings/SystemSettings")),
  pos: lazyRoute(() => import("@/views/pos/Pos")),
  blank: lazyRoute(() => import("@/views/dashboard/Blank")),
  login: lazyRoute(() => import("@/views/auth/Login")),
  register: lazyRoute(() => import("@/views/auth/Register")),
  forgotPassword: lazyRoute(() => import("@/views/auth/ForgotPassword")),
  resetPassword: lazyRoute(() => import("@/views/auth/ResetPassword")),
  emailVerification: lazyRoute(() => import("@/views/auth/EmailVerification")),
  twoStepVerification: lazyRoute(() => import("@/views/auth/TwoStepVerification")),
  lockScreen: lazyRoute(() => import("@/views/auth/LockScreen")),
  terms: lazyRoute(() => import("@/views/legal/Terms")),
  privacyPolicy: lazyRoute(() => import("@/views/legal/PrivacyPolicy")),
};


const keys = Object.keys(all_routes) as RouteKey[];
const special = new Set<RouteKey>([...authRouteKeys, ...legalRouteKeys, ...posRouteKeys]);

const toRoute = (key: RouteKey): AppRoute => ({
  id: key,
  path: all_routes[key],
  element: pages[key],
});

export const publicRoutes: AppRoute[] = keys.filter((k) => !special.has(k)).map(toRoute);
export const authRoutes: AppRoute[] = [...authRouteKeys, ...legalRouteKeys].map(toRoute);
export const posPage: AppRoute[] = posRouteKeys.map(toRoute);
