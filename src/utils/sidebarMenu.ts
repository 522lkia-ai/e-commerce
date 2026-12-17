// Sidebar rail + flyout data, ported from partials/sidebar.html.
import type { RouteKey } from "@/routes/all_routes";

export interface MenuLink { label: string; routeKey: RouteKey }
export interface MenuFlyout { title: string; description: string; links: MenuLink[] }
export interface RailItem {
  id: string;
  label: string;
  title: string;
  icon: string;
  badge?: string;
  routeKey?: RouteKey;
  flyout?: MenuFlyout;
}

export const railMenu: RailItem[] = [
  {
    id: "index",
    label: "Dashboard",
    title: "Dashboard",
    icon: "ti-layout-dashboard",
    routeKey: "index",
  },
  {
    id: "pos",
    label: "POS",
    title: "POS Terminal",
    icon: "ti-cash-register",
    routeKey: "pos",
  },
  {
    id: "catalog",
    label: "Catalog",
    title: "Catalog Management",
    icon: "ti-package",
    flyout: {
      title: "Catalog Management",
      description: "Products, categories and stock",
      links: [
        { label: "All Products", routeKey: "products" },
        { label: "Product Details", routeKey: "productDetails" },
        { label: "Add Product", routeKey: "addProduct" },
        { label: "Categories", routeKey: "categories" },
        { label: "Sub Categories", routeKey: "subCategories" },
        { label: "Product Attributes", routeKey: "productAttributes" },
        { label: "Product Variants", routeKey: "productVariants" },
        { label: "Brands", routeKey: "brands" },
        { label: "Product Reviews", routeKey: "productReviews" },
        { label: "Inventory Management", routeKey: "inventory" },
      ],
    },
  },
  {
    id: "orders",
    label: "Orders",
    title: "Orders Management",
    icon: "ti-shopping-cart",
    badge: "4",
    flyout: {
      title: "Orders Management",
      description: "Track and fulfil every order",
      links: [
        { label: "All Orders", routeKey: "orders" },
        { label: "New Orders", routeKey: "newOrders" },
        { label: "Pending Orders", routeKey: "pendingOrders" },
        { label: "Processing Orders", routeKey: "processingOrders" },
        { label: "Shipped Orders", routeKey: "shippedOrders" },
        { label: "Delivered Orders", routeKey: "deliveredOrders" },
        { label: "Cancelled Orders", routeKey: "cancelledOrders" },
        { label: "Returned Orders", routeKey: "returnedOrders" },
        { label: "Order Details", routeKey: "orderDetails" },
      ],
    },
  },
  {
    id: "customers",
    label: "Customers",
    title: "Customers",
    icon: "ti-users",
    flyout: {
      title: "Customers",
      description: "Profiles, groups and reviews",
      links: [
        { label: "All Customers", routeKey: "customers" },
        { label: "Customer Groups", routeKey: "customerGroups" },
        { label: "Customer Details", routeKey: "customerDetails" },
        { label: "Customer Reviews", routeKey: "customerReviews" },
        { label: "Customer Wishlist", routeKey: "customerWishlist" },
      ],
    },
  },
  {
    id: "payments",
    label: "Payments",
    title: "Payments & Finance",
    icon: "ti-credit-card",
    flyout: {
      title: "Payments & Finance",
      description: "Transactions, refunds and payouts",
      links: [
        { label: "Transactions", routeKey: "transactions" },
        { label: "Payment Methods", routeKey: "paymentMethods" },
        { label: "Refund Management", routeKey: "refundManagement" },
        { label: "Invoices", routeKey: "invoices" },
        { label: "Tax Management", routeKey: "taxManagement" },
        { label: "Payouts", routeKey: "payouts" },
      ],
    },
  },
  {
    id: "shipping",
    label: "Shipping",
    title: "Shipping & Delivery",
    icon: "ti-truck-delivery",
    flyout: {
      title: "Shipping & Delivery",
      description: "Methods, zones and partners",
      links: [
        { label: "Shipping Methods", routeKey: "shippingMethods" },
        { label: "Shipping Zones", routeKey: "shippingZones" },
        { label: "Delivery Partners", routeKey: "deliveryPartners" },
        { label: "Shipment Tracking", routeKey: "shipmentTracking" },
        { label: "Delivery Charges", routeKey: "deliveryCharges" },
      ],
    },
  },
  {
    id: "marketing",
    label: "Marketing",
    title: "Marketing & Promotions",
    icon: "ti-speakerphone",
    flyout: {
      title: "Marketing & Promotions",
      description: "Coupons, campaigns and offers",
      links: [
        { label: "Coupons", routeKey: "coupons" },
        { label: "Discounts", routeKey: "discounts" },
        { label: "Flash Sales", routeKey: "flashSales" },
        { label: "Campaigns", routeKey: "campaigns" },
        { label: "Gift Cards", routeKey: "giftCards" },
        { label: "Affiliate Marketing", routeKey: "affiliateMarketing" },
        { label: "Email Marketing", routeKey: "emailMarketing" },
      ],
    },
  },
  {
    id: "reports",
    label: "Reports",
    title: "Reports & Analytics",
    icon: "ti-chart-bar",
    flyout: {
      title: "Reports & Analytics",
      description: "Sales, revenue and performance",
      links: [
        { label: "Sales Reports", routeKey: "salesReports" },
        { label: "Revenue Reports", routeKey: "revenueReports" },
        { label: "Product Performance", routeKey: "productPerformance" },
        { label: "Customer Analytics", routeKey: "customerAnalytics" },
        { label: "Inventory Reports", routeKey: "inventoryReports" },
        { label: "Conversion Analytics", routeKey: "conversionAnalytics" },
      ],
    },
  },
  {
    id: "store",
    label: "Store",
    title: "Store Management",
    icon: "ti-building-store",
    flyout: {
      title: "Store Management",
      description: "Storefront, pages and content",
      links: [
        { label: "Store Profile", routeKey: "storeProfile" },
        { label: "Store Settings", routeKey: "storeSettings" },
        { label: "Website Banners", routeKey: "websiteBanners" },
        { label: "Homepage Sections", routeKey: "homepageSections" },
        { label: "Navigation Menus", routeKey: "navigationMenus" },
        { label: "CMS Pages", routeKey: "cmsPages" },
        { label: "Blog Management", routeKey: "blogManagement" },
      ],
    },
  },
  {
    id: "support",
    label: "Support",
    title: "Support & Communication",
    icon: "ti-headset",
    flyout: {
      title: "Support & Communication",
      description: "Tickets, chat and messages",
      links: [
        { label: "Support Tickets", routeKey: "supportTickets" },
        { label: "Live Chat", routeKey: "liveChat" },
        { label: "Contact Messages", routeKey: "contactMessages" },
        { label: "FAQs", routeKey: "faqs" },
        { label: "Notifications", routeKey: "notifications" },
      ],
    },
  },
  {
    id: "access",
    label: "Access",
    title: "Users & Access",
    icon: "ti-shield-lock",
    flyout: {
      title: "Users & Access",
      description: "Admins, roles and audit logs",
      links: [
        { label: "Admin Users", routeKey: "adminUsers" },
        { label: "Roles", routeKey: "roles" },
        { label: "Permissions", routeKey: "permissions" },
        { label: "Activity Logs", routeKey: "activityLogs" },
        { label: "Audit Logs", routeKey: "auditLogs" },
      ],
    },
  },
  {
    id: "settings",
    label: "Settings",
    title: "Settings",
    icon: "ti-settings",
    flyout: {
      title: "Settings",
      description: "Store, payments, tax and more",
      links: [
        { label: "General Settings", routeKey: "generalSettings" },
        { label: "Payment Settings", routeKey: "paymentSettings" },
        { label: "Shipping Settings", routeKey: "shippingSettings" },
        { label: "Tax Settings", routeKey: "taxSettings" },
        { label: "Email Settings", routeKey: "emailSettings" },
        { label: "SEO Settings", routeKey: "seoSettings" },
        { label: "Integrations", routeKey: "integrations" },
        { label: "System Settings", routeKey: "systemSettings" },
      ],
    },
  },
  {
    id: "auth",
    label: "Auth",
    title: "Auth Pages",
    icon: "ti-lock-access",
    flyout: {
      title: "Auth Pages",
      description: "Sign-in, sign-up and account security",
      links: [
        { label: "Login", routeKey: "login" },
        { label: "Register", routeKey: "register" },
        { label: "Forgot Password", routeKey: "forgotPassword" },
        { label: "Reset Password", routeKey: "resetPassword" },
        { label: "Email Verification", routeKey: "emailVerification" },
        { label: "Two-Step Verification", routeKey: "twoStepVerification" },
        { label: "Lock Screen", routeKey: "lockScreen" },
      ],
    },
  },
];

export const outlets = ["Main Store · Downtown", "Mall Outlet", "Airport Kiosk", "Online Store"];
