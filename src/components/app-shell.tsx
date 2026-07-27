import Link from "next/link";
import { logout } from "@/features/auth/actions";
import type { AppProfile } from "@/features/auth/session";
import { canAccessPath } from "@/features/auth/authorization";
import { LeafIcon } from "@/components/icons";

const navigation = [
  { href: "/quy-trinh", label: "Quy trình", marker: "00" },
  { href: "/tong-quan", label: "Tổng quan", marker: "01" },
  { href: "/ban-hang", label: "Bán hàng", marker: "02" },
  { href: "/mua-hang", label: "Mua hàng", marker: "03" },
  { href: "/san-xuat", label: "Đóng gói", marker: "04" },
  { href: "/ton-kho", label: "Tồn kho", marker: "05" },
  { href: "/bom", label: "Định mức BOM", marker: "06" },
  { href: "/doi-tac", label: "Đối tác", marker: "07" },
  { href: "/tai-chinh", label: "Sổ quỹ", marker: "08" },
  { href: "/phan-tich-pnl", label: "Phân tích P&L", marker: "09" },
  { href: "/du-lieu-nen", label: "Nạp Dữ Liệu", marker: "10" },
  { href: "/quan-tri", label: "Quản trị", marker: "11" },
];

export function AppShell({ profile, children }: { profile: AppProfile; children: React.ReactNode }) {
  const allowedNavigation = navigation.filter((item) => canAccessPath(profile.role, item.href));
  const mobileNavigation = allowedNavigation.filter((item) =>
    ["/quy-trinh", "/tong-quan", "/ban-hang", "/mua-hang", "/ton-kho"].includes(item.href),
  ).slice(0, 5);
  const roleLabel = profile.role === "admin"
    ? "Quản trị viên"
    : profile.role === "cashier"
      ? "Nhân viên thu ngân"
      : "Nhân viên kho";

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="hidden border-r bg-primary-strong text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
        <div className="flex h-20 items-center gap-3 border-b border-white/10 px-6">
          <span className="grid size-11 place-items-center rounded-[14px] bg-accent text-primary-strong">
            <LeafIcon className="size-6" />
          </span>
          <div>
            <p className="font-bold">Bơ Store</p>
            <p className="text-[11px] font-medium text-[#95ad9e]">Quản lý cửa hàng</p>
          </div>
        </div>
        <nav aria-label="Điều hướng chính" className="flex-1 space-y-1 overflow-y-auto p-3">
          {allowedNavigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium text-[#c9d8ce] transition hover:bg-white/8 hover:text-white"
            >
              <span className="w-6 text-[10px] font-bold tabular-nums text-[#6f8f7b] group-hover:text-accent">
                {item.marker}
              </span>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-white/10 p-4">
          <div className="mb-3 flex items-center gap-3 px-2">
            <span className="grid size-9 place-items-center rounded-full bg-white/10 text-xs font-bold">
              {profile.fullName
                .split(" ")
                .slice(-2)
                .map((part) => part[0])
                .join("")
                .toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold">{profile.fullName}</p>
              <p className="text-[10px] text-[#95ad9e]">{profile.isDemo ? "Chế độ demo" : roleLabel}</p>
            </div>
          </div>
          <form action={logout}>
            <button className="min-h-11 w-full cursor-pointer rounded-xl border border-white/10 px-3 text-left text-xs font-semibold text-[#c9d8ce] hover:bg-white/8">
              Đăng xuất
            </button>
          </form>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between border-b bg-surface/92 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 lg:hidden">
            <span className="grid size-10 place-items-center rounded-xl bg-primary text-white">
              <LeafIcon className="size-5" />
            </span>
            <p className="font-bold text-primary-strong">Bơ Store</p>
          </div>
          <div className="hidden lg:block">
            <p className="text-xs font-semibold text-muted">Cửa hàng đang hoạt động</p>
          </div>
          <div className="flex items-center gap-2">
            {profile.isDemo && (
              <span className="rounded-full bg-warning/10 px-3 py-1.5 text-xs font-semibold text-[#7b4d0c]">
                Dữ liệu demo
              </span>
            )}
            <Link
              href="/tien-do"
              className="flex min-h-10 items-center rounded-xl border bg-white px-3 text-xs font-semibold text-primary hover:bg-surface-soft"
            >
              Tiến độ
            </Link>
          </div>
        </header>
        <div className="pb-20 lg:pb-0">{children}</div>
      </div>

      <nav
        aria-label="Điều hướng di động"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-surface/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur lg:hidden"
      >
        {mobileNavigation.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg text-[10px] font-semibold text-muted hover:bg-surface-soft hover:text-primary"
          >
            <span className="text-xs font-bold tabular-nums">{item.marker}</span>
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
