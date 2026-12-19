export const ADMIN_NAV = [
  { href: "/admin", label: "Dashboard", icon: "dashboard", roles: ["OWNER", "MANAGER"] },
  { href: "/admin/orders", label: "Orders", icon: "orders", roles: ["OWNER", "MANAGER", "COURIER"] },
  { href: "/admin/products", label: "Products", icon: "products", roles: ["OWNER", "MANAGER"] },
  { href: "/admin/categories", label: "Categories", icon: "categories", roles: ["OWNER", "MANAGER"] },
  { href: "/admin/customers", label: "Customers", icon: "customers", roles: ["OWNER", "MANAGER"] },
  { href: "/admin/messages", label: "Messages", icon: "messages", roles: ["OWNER", "MANAGER"] },
  { href: "/admin/promotions", label: "Banners & codes", icon: "promotions", roles: ["OWNER", "MANAGER"] },
  { href: "/admin/settings", label: "Settings", icon: "settings", roles: ["OWNER"] },
] as const;
