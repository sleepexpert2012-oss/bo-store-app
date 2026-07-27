import type { Metadata } from "next";
import { formatVnd } from "@/lib/format";
import { demoMaterials } from "@/data/cup-demo";

export const metadata: Metadata = {
  title: "Vật tư",
};

export default function MaterialsPage() {
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-warning">Master Data · Vật tư</p>
          <h1 className="mt-2 text-3xl font-bold tracking-[-0.035em]">Danh mục vật tư</h1>
          <p className="mt-2 text-sm text-muted">Bơ, nguyên liệu phụ và vật tư đóng gói được mua, theo dõi tồn và tiêu hao theo từng ly.</p>
        </div>
        <button className="min-h-12 cursor-pointer rounded-xl bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-strong">
          Thêm vật tư
        </button>
      </div>

      <div className="mt-7 grid gap-3 rounded-[18px] border bg-surface p-3 md:grid-cols-[minmax(0,1fr)_220px_auto]">
        <label className="sr-only" htmlFor="material-search">Tìm vật tư</label>
        <input id="material-search" type="search" placeholder="Tìm tên hoặc mã vật tư..." className="h-11 rounded-xl border bg-background px-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" />
        <select aria-label="Lọc danh mục vật tư" className="h-11 rounded-xl border bg-white px-4 text-sm font-medium outline-none">
          <option>Tất cả danh mục</option>
          <option>Nguyên liệu chính</option>
          <option>Nguyên liệu phụ</option>
          <option>Vật tư đóng gói</option>
        </select>
        <button className="min-h-11 cursor-pointer rounded-xl border bg-white px-4 text-xs font-semibold text-primary hover:bg-surface-soft">
          Chỉ xem tồn thấp
        </button>
      </div>

      <div className="mt-5 overflow-hidden rounded-[20px] border bg-surface">
        <div className="hidden grid-cols-[1.35fr_0.75fr_0.45fr_0.7fr_0.65fr_0.6fr_0.55fr] gap-4 border-b bg-surface-soft/70 px-5 py-3 text-xs font-bold text-muted lg:grid">
          <span>Nguyên liệu / vật tư</span><span>Phân loại</span><span>Đơn vị</span><span>Giá chuẩn</span><span>Tồn kho</span><span>Tồn tối thiểu</span><span>Kiểm soát</span>
        </div>
        <div className="divide-y">
          {demoMaterials.map((material) => {
            const isLow = material.stock < material.minimum;
            return (
              <article key={material.sku} className="grid gap-4 px-4 py-4 hover:bg-surface-soft/45 sm:px-5 lg:grid-cols-[1.35fr_0.75fr_0.45fr_0.7fr_0.65fr_0.6fr_0.55fr] lg:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold">{material.name}</p>
                    {isLow && <span className="rounded-full bg-danger/10 px-2 py-0.5 text-[10px] font-bold text-danger">Tồn thấp</span>}
                  </div>
                  <p className="mt-1 text-[11px] font-semibold text-muted">{material.sku}</p>
                </div>
                <p className="text-sm text-muted">{material.category}</p>
                <p className="text-sm font-semibold">{material.unit}</p>
                <p className="text-sm font-bold tabular-nums">{formatVnd(material.cost)}</p>
                <p className={`text-sm font-bold tabular-nums ${isLow ? "text-danger" : "text-primary"}`}>{material.stock}</p>
                <p className="text-sm font-medium tabular-nums">{material.minimum}</p>
                <div className="flex items-center justify-between gap-2">
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${material.expiry ? "bg-warning/10 text-[#80500e]" : "bg-surface-soft text-muted"}`}>
                    {material.expiry ? "FEFO" : material.batch ? "Theo lô" : "Thường"}
                  </span>
                  <button className="min-h-10 cursor-pointer rounded-lg px-3 text-xs font-semibold text-primary hover:bg-primary/10">Sửa</button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </main>
  );
}
