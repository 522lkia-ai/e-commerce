import type { RouteKey } from "@/routes/all_routes";

export interface ModulePage { routeKey: RouteKey; label: string; icon: string }
export interface ModuleGroup { label: string; icon: string; pages: ModulePage[] }

/** Hero page pills (.cnav) per module, ported from modules/nav.js. */
export const moduleGroups = {
  dashboard: { label: "Dashboard", icon: "ti-layout-dashboard", pages: [
    { routeKey: "index", label: "Overview", icon: "ti-home" },
    { routeKey: "salesDashboard", label: "Sales", icon: "ti-chart-line" },
    { routeKey: "analyticsDashboard", label: "Analytics", icon: "ti-chart-pie" },
    { routeKey: "liveStoreActivity", label: "Live Activity", icon: "ti-activity" },
  ] },
  catalog: { label: "Catalog", icon: "ti-package", pages: [
    { routeKey: "products", label: "All Products", icon: "ti-package" },
    { routeKey: "productDetails", label: "Details", icon: "ti-zoom-scan" },
    { routeKey: "addProduct", label: "Add Product", icon: "ti-square-plus" },
    { routeKey: "categories", label: "Categories", icon: "ti-category" },
    { routeKey: "subCategories", label: "Sub Categories", icon: "ti-category-2" },
    { routeKey: "productAttributes", label: "Attributes", icon: "ti-adjustments-horizontal" },
    { routeKey: "productVariants", label: "Variants", icon: "ti-versions" },
    { routeKey: "brands", label: "Brands", icon: "ti-award" },
    { routeKey: "productReviews", label: "Reviews", icon: "ti-star" },
    { routeKey: "inventory", label: "Inventory", icon: "ti-building-warehouse" },
  ] },
  orders: { label: "Orders", icon: "ti-shopping-cart", pages: [
    { routeKey: "orders", label: "All Orders", icon: "ti-shopping-cart" },
    { routeKey: "newOrders", label: "New", icon: "ti-shopping-cart-plus" },
    { routeKey: "pendingOrders", label: "Pending", icon: "ti-clock" },
    { routeKey: "processingOrders", label: "Processing", icon: "ti-box" },
    { routeKey: "shippedOrders", label: "Shipped", icon: "ti-truck-delivery" },
    { routeKey: "deliveredOrders", label: "Delivered", icon: "ti-circle-check" },
    { routeKey: "cancelledOrders", label: "Cancelled", icon: "ti-circle-x" },
    { routeKey: "returnedOrders", label: "Returned", icon: "ti-arrow-back-up" },
    { routeKey: "orderDetails", label: "Order Details", icon: "ti-receipt" },
  ] },
  customers: { label: "Customers", icon: "ti-users", pages: [
    { routeKey: "customers", label: "All Customers", icon: "ti-users" },
    { routeKey: "customerGroups", label: "Groups", icon: "ti-users-group" },
    { routeKey: "customerDetails", label: "Details", icon: "ti-user-circle" },
    { routeKey: "customerReviews", label: "Reviews", icon: "ti-message-star" },
    { routeKey: "customerWishlist", label: "Wishlist", icon: "ti-heart" },
  ] },
  payments: { label: "Payments", icon: "ti-credit-card", pages: [
    { routeKey: "transactions", label: "Transactions", icon: "ti-arrows-exchange" },
    { routeKey: "paymentMethods", label: "Methods", icon: "ti-credit-card" },
    { routeKey: "refundManagement", label: "Refunds", icon: "ti-receipt-refund" },
    { routeKey: "invoices", label: "Invoices", icon: "ti-file-invoice" },
    { routeKey: "taxManagement", label: "Tax", icon: "ti-percentage" },
    { routeKey: "payouts", label: "Payouts", icon: "ti-building-bank" },
  ] },
  shipping: { label: "Shipping", icon: "ti-truck-delivery", pages: [
    { routeKey: "shippingMethods", label: "Methods", icon: "ti-truck" },
    { routeKey: "shippingZones", label: "Zones", icon: "ti-map-2" },
    { routeKey: "deliveryPartners", label: "Partners", icon: "ti-building-factory-2" },
    { routeKey: "shipmentTracking", label: "Tracking", icon: "ti-radar" },
    { routeKey: "deliveryCharges", label: "Charges", icon: "ti-coin" },
  ] },
  marketing: { label: "Marketing", icon: "ti-speakerphone", pages: [
    { routeKey: "coupons", label: "Coupons", icon: "ti-ticket" },
    { routeKey: "discounts", label: "Discounts", icon: "ti-discount" },
    { routeKey: "flashSales", label: "Flash Sales", icon: "ti-bolt" },
    { routeKey: "campaigns", label: "Campaigns", icon: "ti-speakerphone" },
    { routeKey: "giftCards", label: "Gift Cards", icon: "ti-gift" },
    { routeKey: "affiliateMarketing", label: "Affiliates", icon: "ti-affiliate" },
    { routeKey: "emailMarketing", label: "Email", icon: "ti-mail" },
  ] },
  reports: { label: "Reports & Analytics", icon: "ti-chart-bar", pages: [
    { routeKey: "salesReports", label: "Sales", icon: "ti-chart-line" },
    { routeKey: "revenueReports", label: "Revenue", icon: "ti-coin" },
    { routeKey: "productPerformance", label: "Products", icon: "ti-package" },
    { routeKey: "customerAnalytics", label: "Customers", icon: "ti-users" },
    { routeKey: "inventoryReports", label: "Inventory", icon: "ti-building-warehouse" },
    { routeKey: "conversionAnalytics", label: "Conversion", icon: "ti-filter" },
  ] },
  store: { label: "Store Management", icon: "ti-building-store", pages: [
    { routeKey: "storeProfile", label: "Profile", icon: "ti-building-store" },
    { routeKey: "storeSettings", label: "Settings", icon: "ti-adjustments" },
    { routeKey: "websiteBanners", label: "Banners", icon: "ti-photo" },
    { routeKey: "homepageSections", label: "Homepage", icon: "ti-layout-board" },
    { routeKey: "navigationMenus", label: "Menus", icon: "ti-menu-2" },
    { routeKey: "cmsPages", label: "CMS Pages", icon: "ti-file-text" },
    { routeKey: "blogManagement", label: "Blog", icon: "ti-news" },
  ] },
  support: { label: "Support & Communication", icon: "ti-headset", pages: [
    { routeKey: "supportTickets", label: "Tickets", icon: "ti-ticket" },
    { routeKey: "liveChat", label: "Live Chat", icon: "ti-messages" },
    { routeKey: "contactMessages", label: "Messages", icon: "ti-mail" },
    { routeKey: "faqs", label: "FAQs", icon: "ti-help-circle" },
    { routeKey: "notifications", label: "Notifications", icon: "ti-bell" },
  ] },
  access: { label: "Users & Access", icon: "ti-shield-lock", pages: [
    { routeKey: "adminUsers", label: "Admin Users", icon: "ti-user-shield" },
    { routeKey: "roles", label: "Roles", icon: "ti-id-badge-2" },
    { routeKey: "permissions", label: "Permissions", icon: "ti-lock-access" },
    { routeKey: "activityLogs", label: "Activity", icon: "ti-activity" },
    { routeKey: "auditLogs", label: "Audit", icon: "ti-clipboard-check" },
  ] },
  settings: { label: "Settings", icon: "ti-settings", pages: [
    { routeKey: "generalSettings", label: "General", icon: "ti-settings" },
    { routeKey: "paymentSettings", label: "Payments", icon: "ti-credit-card" },
    { routeKey: "shippingSettings", label: "Shipping", icon: "ti-truck" },
    { routeKey: "taxSettings", label: "Tax", icon: "ti-percentage" },
    { routeKey: "emailSettings", label: "Email", icon: "ti-mail-cog" },
    { routeKey: "seoSettings", label: "SEO", icon: "ti-seo" },
    { routeKey: "integrations", label: "Integrations", icon: "ti-plug-connected" },
    { routeKey: "systemSettings", label: "System", icon: "ti-server-cog" },
  ] },
} satisfies Record<string, ModuleGroup>;

export type ModuleGroupKey = keyof typeof moduleGroups;
