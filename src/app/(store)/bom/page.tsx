import type { Metadata } from "next";
import Link from "next/link";
import { calculateDemoBomCost, demoCupProducts, getDemoMaterial } from "@/data/cup-demo";
import { BomBuilderDialog } from "@/features/bom/bom-builder-dialog";
import { formatVnd } from "@/lib/format";

export const metadata: Metadata = {
  title: "Định mức BOM",
};

export default async function BomPage({
  searchParams,
}: {
  searchParams: Promise<{ sku?: string }>;
}) {
  const { sku } = await searchParams;
  const selectedProduct = demoCupProducts.find((product) => product.sku === sku) ?? demoCupProducts[0];
  const selectedCost = calculateDemoBomCost(selectedProduct);

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">06 · Công thức theo ly</p>
          <h1 className="mt-2 text-3xl font-bold tracking-[-0.035em]">Định mức sản phẩm (BOM)</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            Mỗi món bán ra là một ly. BOM xác định lượng bơ, nguyên liệu phụ, ly, nắp và dụng cụ đi kèm.
          </p>
        </div>
        <BomBuilderDialog />
      </div>

      <section className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5" aria-label="Mười sản phẩm demo">
        {demoCupProducts.map((product) => {
          const cost = calculateDemoBomCost(product);
          return (
            <Link
              key={product.sku}
              href={`/bom?sku=${encodeURIComponent(product.sku)}#chi-tiet`}
              aria-current={product.sku === selectedProduct.sku ? "true" : undefined}
              className={`group rounded-[18px] border bg-surface p-4 transition hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(32,54,41,0.08)] ${
                product.sku === selectedProduct.sku ? "border-primary/40 ring-2 ring-primary/5" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`grid size-8 place-items-center rounded-lg text-[10px] font-bold ${
                  product.sku === selectedProduct.sku ? "bg-primary text-white" : "bg-surface-soft text-muted"
                }`}>
                  {String(product.number).padStart(2, "0")}
                </span>
                <span className="rounded-full bg-primary/10 px-2 py-1 text-[9px] font-bold text-primary">{product.bomVersion} · Active</span>
              </div>
              <h2 className="mt-4 min-h-10 text-sm font-bold leading-5 group-hover:text-primary">{product.name}</h2>
              <p className="mt-1 text-[10px] font-semibold text-muted">{product.sku} · {product.size}</p>
              <div className="mt-4 flex items-end justify-between gap-2 border-t pt-3">
                <div>
                  <p className="text-[9px] font-semibold text-muted">Giá vốn BOM</p>
                  <p className="mt-1 text-xs font-bold tabular-nums">{formatVnd(cost)}</p>
                </div>
                <span className="text-[10px] font-bold text-primary">{product.lines.length} NVL</span>
              </div>
            </Link>
          );
        })}
      </section>

      <section id="chi-tiet" className="mt-7 scroll-mt-20 overflow-hidden rounded-[22px] border bg-surface">
        <div className="flex flex-col justify-between gap-4 border-b p-5 sm:flex-row sm:items-center sm:p-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-bold text-primary">{selectedProduct.sku} · BOM {selectedProduct.bomVersion}</p>
              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[9px] font-bold text-primary">Đang áp dụng</span>
            </div>
            <h2 className="mt-2 text-xl font-bold">{selectedProduct.name}</h2>
            <p className="mt-1 text-xs text-muted">Đầu ra chuẩn: 1 ly {selectedProduct.size} · Hiệu lực {selectedProduct.effective}</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-surface-soft px-4 py-3">
              <p className="text-[9px] font-bold uppercase tracking-[0.1em] text-muted">Giá bán</p>
              <p className="mt-1 text-sm font-bold tabular-nums">{formatVnd(selectedProduct.price)}</p>
            </div>
            <div className="rounded-xl bg-accent/15 px-4 py-3">
              <p className="text-[9px] font-bold uppercase tracking-[0.1em] text-[#617d1c]">Giá vốn chuẩn</p>
              <p className="mt-1 text-sm font-bold text-primary-strong tabular-nums">{formatVnd(selectedCost)}</p>
            </div>
          </div>
        </div>

        <div className="hidden grid-cols-[1.3fr_0.65fr_0.6fr_0.55fr_0.7fr_0.65fr] gap-4 border-b bg-surface-soft/70 px-6 py-3 text-xs font-bold text-muted lg:grid">
          <span>Nguyên liệu / vật tư</span><span>Phân loại</span><span>Định mức</span><span>Hao hụt</span><span>Sau hao hụt</span><span>Chi phí</span>
        </div>
        <div className="divide-y">
          {selectedProduct.lines.map((line) => {
            const material = getDemoMaterial(line.materialSku);
            if (!material) return null;
            const required = line.quantity * (1 + line.wastagePercent / 100);
            const cost = required * material.cost;
            const typeLabel = material.category === "Vật tư đóng gói" ? "Bao bì" : "Nguyên liệu";

            return (
              <article key={line.materialSku} className="grid gap-3 px-5 py-4 sm:px-6 lg:grid-cols-[1.3fr_0.65fr_0.6fr_0.55fr_0.7fr_0.65fr] lg:items-center">
                <div>
                  <p className="text-sm font-bold">{material.name}</p>
                  <p className="mt-1 text-[10px] font-semibold text-muted">{material.sku}</p>
                </div>
                <span className={`w-fit rounded-full px-2.5 py-1 text-[10px] font-bold ${
                  typeLabel === "Nguyên liệu" ? "bg-primary/10 text-primary" : "bg-warning/10 text-[#80500e]"
                }`}>
                  {typeLabel}
                </span>
                <p className="text-sm font-semibold tabular-nums">{line.quantity.toLocaleString("vi-VN")} {material.unit}</p>
                <p className="text-sm font-semibold tabular-nums">{line.wastagePercent}%</p>
                <p className="text-sm font-bold text-primary tabular-nums">{required.toLocaleString("vi-VN", { maximumFractionDigits: 2 })} {material.unit}</p>
                <p className="text-sm font-bold tabular-nums">{formatVnd(cost)}</p>
              </article>
            );
          })}
        </div>

        <div className="grid gap-4 border-t bg-primary-strong p-5 text-white sm:grid-cols-3 sm:p-6">
          <div>
            <p className="text-xs text-[#9fb5a6]">Đầu ra</p>
            <p className="mt-1 text-lg font-bold">1 ly · {selectedProduct.size}</p>
          </div>
          <div>
            <p className="text-xs text-[#9fb5a6]">Tổng định mức</p>
            <p className="mt-1 text-lg font-bold tabular-nums">{selectedProduct.lines.length} thành phần</p>
          </div>
          <div>
            <p className="text-xs text-[#bad75e]">Lãi gộp chuẩn / ly</p>
            <p className="mt-1 text-xl font-bold tabular-nums">{formatVnd(selectedProduct.price - selectedCost)}</p>
          </div>
        </div>
      </section>

      <section className="mt-6 rounded-[20px] border border-warning/30 bg-warning/8 p-5">
        <h2 className="text-sm font-bold text-[#68420c]">Cách trừ tồn khi bán</h2>
        <p className="mt-2 text-xs leading-6 text-[#76541f]">
          Khi đơn có một ly được hoàn tất, hệ thống lấy đúng BOM đang hiệu lực, xuất bơ và nguyên liệu có hạn dùng theo FEFO,
          đồng thời trừ ly, nắp và ống hút. Giá vốn của ly là tổng chi phí thực tế từ các lô đã tiêu hao.
        </p>
      </section>
    </main>
  );
}
