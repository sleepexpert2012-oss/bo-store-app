import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Nạp Dữ Liệu",
};

const masterGroups = [
  {
    number: "01",
    title: "Sản phẩm",
    description: "Mười món thành phẩm bán theo đơn vị ly.",
    count: "10 sản phẩm",
    href: "/san-pham",
    accent: "bg-primary text-white",
  },
  {
    number: "02",
    title: "Vật tư",
    description: "Bơ, nguyên liệu phụ, ly, nắp và dụng cụ đóng gói.",
    count: "18 NVL",
    href: "/vat-tu",
    accent: "bg-warning text-white",
  },
  {
    number: "03",
    title: "Đơn vị tính",
    description: "kg, g, ml, ly và cái với số lẻ phù hợp.",
    count: "8 đơn vị",
    href: "/du-lieu-nen#don-vi",
    accent: "bg-[#3d7187] text-white",
  },
  {
    number: "04",
    title: "Danh mục",
    description: "Phân nhóm riêng cho sản phẩm và vật tư.",
    count: "5 danh mục",
    href: "/du-lieu-nen#danh-muc",
    accent: "bg-accent text-primary-strong",
  },
  {
    number: "05",
    title: "Nhà cung cấp",
    description: "Nguồn mua bơ và bao bì, thông tin thanh toán.",
    count: "4 nhà cung cấp",
    href: "/doi-tac",
    accent: "bg-primary text-white",
  },
  {
    number: "06",
    title: "Khách hàng",
    description: "Khách lẻ, khách sỉ, địa chỉ và điểm tích lũy.",
    count: "8 khách hàng",
    href: "/doi-tac",
    accent: "bg-[#3d7187] text-white",
  },
  {
    number: "07",
    title: "Định mức BOM",
    description: "Công thức nguyên liệu và bao bì cho từng ly.",
    count: "10 BOM",
    href: "/bom",
    accent: "bg-accent text-primary-strong",
  },
  {
    number: "08",
    title: "Quản trị người dùng",
    description: "Phân quyền quản trị, thu ngân và nhân viên kho.",
    count: "3 người dùng",
    href: "/quan-tri#nguoi-dung",
    accent: "bg-warning text-white",
  },
];

const units = [
  ["kg", "Khối lượng", "3 số lẻ"],
  ["g", "Khối lượng", "0 số lẻ"],
  ["lít", "Thể tích", "3 số lẻ"],
  ["ml", "Thể tích", "0 số lẻ"],
  ["ly", "Thành phẩm bán", "0 số lẻ"],
  ["cái", "Bao bì", "0 số lẻ"],
  ["gói", "Nguyên liệu phụ", "0 số lẻ"],
  ["thùng", "Đơn vị mua", "0 số lẻ"],
] as const;

const categories = [
  ["SP-LY", "Sản phẩm theo ly", "Sản phẩm"],
  ["NVL-BO", "Bơ nguyên liệu", "Vật tư"],
  ["NVL-PHU", "Nguyên liệu phụ", "Vật tư"],
  ["VT-DG", "Vật tư đóng gói", "Vật tư"],
  ["CC-DC", "Công cụ dụng cụ", "Vật tư"],
] as const;

const readiness = [
  { label: "Sản phẩm ly có giá bán", value: "10/10", status: "Sẵn sàng" },
  { label: "Nguyên liệu & vật tư có giá mua", value: "18/18", status: "Sẵn sàng" },
  { label: "Sản phẩm có BOM hoạt động", value: "10/10", status: "Sẵn sàng" },
  { label: "SKU thiếu đơn vị tính", value: "0", status: "Không có lỗi" },
];

export default function MasterDataPage() {
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">10 · Nạp Dữ Liệu</p>
          <h1 className="mt-2 text-3xl font-bold tracking-[-0.035em] sm:text-4xl">Nạp Dữ Liệu</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            Một nơi kiểm soát mã hàng, vật tư, đơn vị, đối tác và định mức trước khi phát sinh giao dịch.
          </p>
        </div>
        <div className="rounded-xl border bg-surface px-4 py-3 text-sm">
          <span className="font-semibold text-muted">Mức sẵn sàng</span>
          <span className="ml-3 font-bold text-primary tabular-nums">100%</span>
        </div>
      </div>

      <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Nhóm dữ liệu cần nạp">
        {masterGroups.map((group) => (
          <Link
            key={group.number}
            href={group.href}
            className="group rounded-[20px] border bg-surface p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_38px_rgba(32,54,41,0.08)]"
          >
            <div className="flex items-start justify-between gap-4">
              <span className={`grid size-10 place-items-center rounded-xl text-[11px] font-bold tabular-nums ${group.accent}`}>
                {group.number}
              </span>
              <span className="rounded-full bg-surface-soft px-2.5 py-1 text-[10px] font-bold text-muted">
                {group.count}
              </span>
            </div>
            <h2 className="mt-5 text-lg font-bold tracking-[-0.02em] group-hover:text-primary">{group.title}</h2>
            <p className="mt-2 min-h-12 text-xs leading-5 text-muted">{group.description}</p>
            <p className="mt-5 text-xs font-bold text-primary">Mở danh mục →</p>
          </Link>
        ))}
      </section>

      <section className="mt-7 grid gap-6 xl:grid-cols-2" aria-label="Đơn vị và danh mục chuẩn">
        <article id="don-vi" className="scroll-mt-24 overflow-hidden rounded-[22px] border bg-surface">
          <div className="border-b px-5 py-4 sm:px-6">
            <h2 className="text-lg font-bold">Đơn vị tính</h2>
            <p className="mt-1 text-xs text-muted">Chuẩn dùng chung cho nhập hàng, BOM, tồn kho và bán hàng.</p>
          </div>
          <div className="divide-y">
            {units.map(([code, group, precision]) => (
              <div key={code} className="grid grid-cols-[80px_minmax(0,1fr)_auto] items-center gap-3 px-5 py-3.5 text-sm sm:px-6">
                <span className="font-bold text-primary">{code}</span>
                <span className="text-muted">{group}</span>
                <span className="text-xs font-semibold text-muted">{precision}</span>
              </div>
            ))}
          </div>
        </article>

        <article id="danh-muc" className="scroll-mt-24 overflow-hidden rounded-[22px] border bg-surface">
          <div className="border-b px-5 py-4 sm:px-6">
            <h2 className="text-lg font-bold">Danh mục</h2>
            <p className="mt-1 text-xs text-muted">Phân loại cố định để báo cáo không bị chia nhỏ tùy ý.</p>
          </div>
          <div className="divide-y">
            {categories.map(([code, name, type]) => (
              <div key={code} className="grid grid-cols-[80px_minmax(0,1fr)_auto] items-center gap-3 px-5 py-4 text-sm sm:px-6">
                <span className="text-[10px] font-bold text-muted">{code}</span>
                <span className="font-semibold">{name}</span>
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${type === "Sản phẩm" ? "bg-accent/20 text-primary-strong" : "bg-primary/10 text-primary"}`}>{type}</span>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="mt-7 grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
        <article className="overflow-hidden rounded-[22px] border bg-surface">
          <div className="border-b px-5 py-4 sm:px-6">
            <h2 className="text-lg font-bold">Kiểm tra tính đầy đủ</h2>
            <p className="mt-1 text-xs text-muted">Các điều kiện phải đạt trước khi mua, đóng gói và bán hàng.</p>
          </div>
          <div className="divide-y">
            {readiness.map((item) => (
              <div key={item.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_80px_120px] sm:px-6">
                <p className="text-sm font-semibold">{item.label}</p>
                <p className="text-sm font-bold text-primary tabular-nums">{item.value}</p>
                <p className="hidden rounded-full bg-primary/10 px-3 py-1.5 text-center text-[10px] font-bold text-primary sm:block">
                  {item.status}
                </p>
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-[22px] bg-primary-strong p-6 text-white">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#bad75e]">Nguyên tắc</p>
          <h2 className="mt-3 text-xl font-bold">Master Data quyết định chất lượng giao dịch.</h2>
          <p className="mt-3 text-sm leading-7 text-[#c8d8cd]">
            SKU, đơn vị và BOM đã dùng trong giao dịch không bị xóa. Khi không còn sử dụng, hãy chuyển sang trạng thái ngừng hoạt động để giữ lịch sử.
          </p>
          <Link href="/bom" className="mt-6 flex min-h-11 items-center justify-center rounded-xl bg-accent px-4 text-xs font-bold text-primary-strong hover:bg-[#a4c94b]">
            Kiểm tra định mức BOM
          </Link>
        </article>
      </section>
    </main>
  );
}
