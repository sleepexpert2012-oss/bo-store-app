export type AppRole = "admin" | "cashier" | "warehouse";

const sharedPaths = ["/tong-quan", "/quy-trinh"];

const rolePaths: Record<AppRole, string[]> = {
  admin: ["/"],
  cashier: [...sharedPaths, "/ban-hang", "/doi-tac"],
  warehouse: [...sharedPaths, "/mua-hang", "/san-xuat", "/ton-kho"],
};

const protectedPrefixes = [
  "/tong-quan",
  "/quy-trinh",
  "/ban-hang",
  "/mua-hang",
  "/san-xuat",
  "/ton-kho",
  "/bom",
  "/doi-tac",
  "/tai-chinh",
  "/phan-tich-pnl",
  "/bao-cao",
  "/du-lieu-nen",
  "/san-pham",
  "/vat-tu",
  "/quan-tri",
];

function matchesPrefix(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function isProtectedAppPath(pathname: string) {
  return protectedPrefixes.some((prefix) => matchesPrefix(pathname, prefix));
}

export function canAccessPath(role: AppRole, pathname: string) {
  if (!isProtectedAppPath(pathname) || role === "admin") return true;
  return rolePaths[role].some((prefix) => matchesPrefix(pathname, prefix));
}

export function landingPathForRole(role: AppRole) {
  if (role === "cashier") return "/ban-hang";
  if (role === "warehouse") return "/ton-kho";
  return "/tong-quan";
}

export function assertRole(role: AppRole, allowed: AppRole[]) {
  if (!allowed.includes(role)) {
    throw new Error("FORBIDDEN");
  }
}
