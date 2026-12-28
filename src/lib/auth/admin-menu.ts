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

export function buildAdminAccessSnapshot(
  user: { id: string; email?: string | null; fullName?: string | null },
  permissions: PermissionSnapshot[],
) {
  const normalizedModules = new Set(
    permissions.map((permission) => normalizePermissionKey(permission.module)),
  );
  const normalizedCodes = new Set(permissions.map((permission) => permission.code.toLowerCase()));
  const moduleAliases: Record<string, string[]> = {
    dashboard: ["dashboard", "overview", "store"], product: ["product", "products", "catalog"],
    category: ["category", "categories", "catalog"], voucher: ["voucher", "vouchers", "promotion", "promotions"],
    order: ["order", "orders"], review: ["review", "reviews"], customer: ["customer", "customers"],
    payment: ["payment", "payments"], analytics: ["analytics", "report", "reports"],
    article: ["article", "articles", "content", "cms"], notification: ["notification", "notifications", "order"],
    help: ["help", "support"], setting: ["setting", "settings", "store"], role: ["role", "roles", "permission", "permissions"],
    backup: ["backup", "restore", "setting", "settings"],
  };

  const sidebar = ADMIN_MENU.filter((item) => {
    const aliases = moduleAliases[item.module] ?? [item.module];
    return aliases.some((alias) => {
      const normalizedAlias = normalizePermissionKey(alias);
      return normalizedModules.has(normalizedAlias) ||
        [...normalizedCodes].some((code) =>
          code.startsWith(alias.toLowerCase() + ".") ||
          code.startsWith(alias.toLowerCase() + "_")
        );
    });
  }).map(({ id, label, href, icon }) => ({ id, label, href, icon }));

  return {
    user: { id: user.id, email: user.email ?? null, fullName: user.fullName ?? null },
    sidebar,
    permissions: permissions.map(({ code, module }) => ({ code, module })),
  };
}

export function normalizePermissionKey(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}
