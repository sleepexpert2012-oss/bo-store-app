import type { Metadata } from "next";
import { formatVnd } from "@/lib/format";
import { calculateDemoBomCost, demoCupProducts } from "@/data/cup-demo";

export const metadata: Metadata = { title: "Sản phẩm" };

export default function ProductsPage() {
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Nạp Dữ Liệu</p>
          <h1 className="mt-2 text-3xl font-bold tracking-[-0.035em]">Sản phẩm</h1>
          <p className="mt-2 text-sm text-muted">Danh mục đầu ra bán theo ly; nguyên liệu và bao bì được trừ tự động theo BOM.</p>
        </div>
        <button className="min-h-12 cursor-pointer rounded-xl bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-strong">
          Thêm sản phẩm
        </button>
      </div>

      <div className="mt-7 flex flex-col gap-3 rounded-[18px] border bg-surface p-3 sm:flex-row">
        <label className="sr-only" htmlFor="product-search">Tìm sản phẩm</label>
        <input
          id="product-search"
          type="search"
          placeholder="Tìm theo tên hoặc mã SKU..."
          className="h-11 flex-1 rounded-xl border bg-background px-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
        />
        <select aria-label="Lọc danh mục" className="h-11 rounded-xl border bg-white px-4 text-sm font-medium outline-none">
          <option>Tất cả danh mục</option>
          <option>Sinh tố bơ</option>
          <option>Bơ dầm</option>
          <option>Sinh tố trái cây</option>
          <option>Dinh dưỡng</option>
        </select>
      </div>

      <div className="mt-5 overflow-hidden rounded-[20px] border bg-surface">
        <div className="hidden grid-cols-[1.2fr_0.75fr_0.45fr_0.65fr_0.7fr_0.6fr_0.5fr] gap-4 border-b bg-surface-soft/70 px-5 py-3 text-xs font-bold text-muted lg:grid">
          <span>Sản phẩm</span><span>Danh mục</span><span>Quy cách</span><span>Giá bán</span><span>Giá vốn BOM</span><span>Lãi gộp</span><span>Định mức</span>
        </div>
        <div className="divide-y">
          {demoCupProducts.map((product) => {
            const cost = calculateDemoBomCost(product);
            const grossMargin = ((product.price - cost) / product.price) * 100;
            return (
              <article key={product.sku} className="grid gap-4 px-4 py-4 hover:bg-surface-soft/45 sm:px-5 lg:grid-cols-[1.2fr_0.75fr_0.45fr_0.65fr_0.7fr_0.6fr_0.5fr] lg:items-center">
                <div>
                  <p className="text-sm font-bold">{product.name}</p>
                  <p className="mt-1 text-[11px] font-semibold text-muted">{product.sku} · Sản phẩm {product.number}</p>
                </div>
                <p className="text-sm text-muted">{product.category}</p>
                <p className="text-sm font-semibold">{product.size}</p>
                <p className="text-sm font-bold tabular-nums">{formatVnd(product.price)}</p>
                <p className="text-sm font-bold tabular-nums">{formatVnd(cost)}</p>
                <p className="text-sm font-bold text-primary tabular-nums">{grossMargin.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%</p>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-bold text-primary">{product.bomVersion}</span>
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
