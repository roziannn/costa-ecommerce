export type AdminMenuItem = {
  id: string;
  label: string;
  href: string;
  icon: string;
  module: string;
};

/**
 * The single registry for admin navigation and page-level module ownership.
 * Permission codes remain database-managed; this file only connects routes
 * to the permission module configured in CORE_Permissions.
 */
export const ADMIN_MENU: AdminMenuItem[] = [
  { id: "overview", icon: "LayoutDashboard", label: "Overview", href: "/admin", module: "dashboard" },
  { id: "products", icon: "Package", label: "Products", href: "/admin/products", module: "product" },
  { id: "categories", icon: "Tags", label: "Categories", href: "/admin/categories", module: "category" },
  { id: "vouchers", icon: "TicketPercent", label: "Vouchers", href: "/admin/vouchers", module: "voucher" },
  { id: "orders", icon: "ShoppingCart", label: "Orders", href: "/admin/orders", module: "order" },
  { id: "reviews", icon: "MessageSquareText", label: "Ulasan pelanggan", href: "/admin/reviews", module: "review" },
  { id: "customers", icon: "Users", label: "Customers", href: "/admin/customers", module: "customer" },
  { id: "payments", icon: "CreditCard", label: "Payments", href: "/admin/payments", module: "payment" },
  { id: "analytics", icon: "ChartNoAxesCombined", label: "Analytics", href: "/admin/analytics", module: "analytics" },
  { id: "articles", icon: "BookOpen", label: "Articles", href: "/admin/articles", module: "article" },
  { id: "notifications", icon: "Mail", label: "Notifikasi", href: "/admin/notifications", module: "notification" },
  { id: "help", icon: "CircleHelp", label: "Bantuan", href: "/admin/help", module: "help" },
  { id: "settings", icon: "Settings", label: "Settings", href: "/admin/settings", module: "setting" },
  { id: "roles", icon: "Users", label: "Roles & Permissions", href: "/admin/roles", module: "role" },
  { id: "backup", icon: "Database", label: "Backup & Restore", href: "/admin/backup", module: "backup" },
];

export type PermissionSnapshot = {
  code: string;
  module: string;
};

export function getMenuPermissionAliases(item: SavedAdminMenuItem) {
  const route = item.href.split("?")[0].split("/").filter(Boolean).at(-1) ?? "";
  const aliases: Record<string, string[]> = {
    admin: ["dashboard", "overview", "store"],
    products: ["product", "products", "catalog"],
    categories: ["category", "categories", "catalog"],
    orders: ["order", "orders"],
    customers: ["customer", "customers"],
    reviews: ["review", "reviews"],
    vouchers: ["voucher", "vouchers", "promotion", "promotions"],
    articles: ["article", "articles", "content", "cms"],
    payments: ["payment", "payments"],
    analytics: ["analytics", "report", "reports"],
    pages: ["page", "pages", "content", "cms"],
    backup: ["backup", "restore", "setting", "settings"],
    roles: ["role", "roles", "permission", "permissions"],
    settings: ["setting", "settings", "store"],
    notifications: ["notification", "notifications", "order"],
    help: ["help", "support"],
  };
  return aliases[route] ?? [route, item.id, item.label];
}

export type SavedAdminMenuItem = {
  id: string;
  label: string;
  href: string;
  icon?: string;
};

const routePermissionAliases: Record<string, string[]> = {
  "": ["dashboard", "overview", "store"],
  products: ["product", "products", "catalog"],
  categories: ["category", "categories", "catalog"],
  orders: ["order", "orders"],
  customers: ["customer", "customers"],
  reviews: ["review", "reviews"],
  vouchers: ["voucher", "vouchers", "promotion", "promotions"],
  articles: ["article", "articles", "content", "cms"],
  payments: ["payment", "payments"],
  analytics: ["analytics", "report", "reports"],
  pages: ["page", "pages", "content", "cms"],
  backup: ["backup", "restore", "setting", "settings"],
  roles: ["role", "roles", "permission", "permissions"],
  settings: ["setting", "settings", "store"],
  notifications: ["notification", "notifications", "order"],
  help: ["help", "support"],
};

export function buildAdminAccessSnapshot(
  user: { id: string; email?: string | null; fullName?: string | null },
  permissions: PermissionSnapshot[],
  menuItems: SavedAdminMenuItem[] = [],
) {
  const normalizedModules = new Set(permissions.map((permission) => normalizePermissionKey(permission.module)));
  const normalizedCodes = permissions.map((permission) => permission.code.toLowerCase());

  const sidebar = menuItems.filter((item) => {
    const segments = item.href.split("?")[0].split("/").filter(Boolean);
    const routeKey = segments.at(-1) === "admin" ? "" : (segments.at(-1) ?? "");
    const aliases = routePermissionAliases[routeKey] ?? [routeKey, item.id, item.label];
    return aliases.some((alias) => {
      const key = normalizePermissionKey(alias);
      return normalizedModules.has(key) ||
        normalizedCodes.some((code) =>
          code.startsWith(alias.toLowerCase() + ".") ||
          code.startsWith(alias.toLowerCase() + "_") ||
          code === alias.toLowerCase()
        );
    });
  }).map(({ id, label, href, icon }) => ({ id, label, href, icon: icon || "LayoutDashboard" }));

  return {
    user: { id: user.id, email: user.email ?? null, fullName: user.fullName ?? null },
    sidebar,
    permissions: permissions.map(({ code, module }) => ({ code, module })),
  };
}

export function normalizePermissionKey(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}
