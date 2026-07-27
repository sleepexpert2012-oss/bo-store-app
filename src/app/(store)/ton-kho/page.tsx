import type { Metadata } from "next";
import { requireProfile } from "@/features/auth/session";
import { InventoryActions } from "@/features/inventory/inventory-actions";
import { reconcileMonthlyWastage } from "@/features/inventory/domain/reconciliation";
import { MonthlyReconciliation, type ReconciliationRow } from "@/features/inventory/monthly-reconciliation";
import { formatVnd } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Tồn kho" };

export default async function InventoryPage() {
  await requireProfile();
  const admin = createAdminClient();
  const monthStart = "2026-07-01T00:00:00+07:00";
  const nextMonthStart = "2026-08-01T00:00:00+07:00";
  const [{ data }, { data: materials }, { data: previousMovements }, { data: periodMovements }] = await Promise.all([
    admin.from("material_batches").select("id, material_id, batch_code, received_date, expiry_date, ripeness, qty_remaining, unit_cost, materials(name, uom_code, sku)").gt("qty_remaining", 0).order("expiry_date", { ascending: true, nullsFirst: false }).order("received_date", { ascending: true }),
    admin.from("materials").select("id, sku, name, uom_code, default_unit_cost").eq("is_active", true).order("sku"),
    admin.from("material_stock_movements").select("material_id, type, qty").lt("created_at", monthStart),
    admin.from("material_stock_movements").select("material_id, type, qty").gte("created_at", monthStart).lt("created_at", nextMonthStart),
  ]);
  const today = new Date("2026-07-27T00:00:00+07:00");
  const batches = (data ?? []).map((batch) => {
    const material = batch.materials?.[0];
    const expiry = batch.expiry_date ? new Date(`${batch.expiry_date}T00:00:00+07:00`) : null;
    const days = expiry ? Math.ceil((expiry.getTime() - today.getTime()) / 86_400_000) : null;
    return {
      id: batch.id,
      code: batch.batch_code,
      material: material?.name ?? "Không xác định",
      sku: material?.sku ?? "",
      received: new Intl.DateTimeFormat("vi-VN").format(new Date(`${batch.received_date}T00:00:00`)),
      expiry: expiry ? new Intl.DateTimeFormat("vi-VN").format(expiry) : "—",
      ripeness: batch.ripeness === "chin" ? "Chín" : batch.ripeness === "gan_chin" ? "Gần chín" : batch.ripeness === "xanh" ? "Xanh" : "—",
      remaining: Number(batch.qty_remaining),
      unit: material?.uom_code ?? "",
      cost: batch.unit_cost,
      status: days !== null && days <= 1 ? "Gấp" : days !== null && days <= 3 ? "Dùng trước" : "Tốt",
    };
  });
  const inventoryValue = batches.reduce((sum, item) => sum + item.cost * item.remaining, 0);
  const avocado = batches.filter((item) => item.sku === "NL-BO-SAP");
  const avocadoQty = avocado.reduce((sum, item) => sum + item.remaining, 0);
  const expiring = batches.filter((item) => item.status !== "Tốt").length;
  const movementSum = (materialId: string, type: string) =>
    (periodMovements ?? []).filter((movement) => movement.material_id === materialId && movement.type === type).reduce((sum, movement) => sum + Number(movement.qty), 0);
  const inboundTypes = new Set(["purchase_in", "production_in", "adjust_in"]);
  const openingByMaterial = new Map<string, number>();
  (previousMovements ?? []).forEach((movement) => {
    const direction = inboundTypes.has(movement.type) ? 1 : -1;
    openingByMaterial.set(movement.material_id, (openingByMaterial.get(movement.material_id) ?? 0) + direction * Number(movement.qty));
  });
  const actualByMaterial = new Map<string, number>();
  (data ?? []).forEach((batch) => actualByMaterial.set(batch.material_id, (actualByMaterial.get(batch.material_id) ?? 0) + Number(batch.qty_remaining)));
  const reconciliationRows: ReconciliationRow[] = (materials ?? []).map((material) => {
    const normPercent = material.sku === "NL-BO-SAP" ? 5 : 2;
    const result = reconcileMonthlyWastage({
      openingStock: Math.max(0, openingByMaterial.get(material.id) ?? 0),
      purchasedIn: movementSum(material.id, "purchase_in"),
      productionIn: movementSum(material.id, "production_in"),
      soldOut: movementSum(material.id, "sale_out"),
      productionOut: movementSum(material.id, "production_out"),
      otherOut: movementSum(material.id, "adjust_out") + movementSum(material.id, "supplier_return_out"),
      actualClosing: actualByMaterial.get(material.id) ?? 0,
      recordedWastage: movementSum(material.id, "wastage_out"),
      normPercent,
      unitCost: Number(material.default_unit_cost),
    });
    return { sku: material.sku, name: material.name, unit: material.uom_code, actualClosing: actualByMaterial.get(material.id) ?? 0, normPercent, ...result };
  }).filter((row) => row.theoreticalClosing !== 0 || row.actualClosing !== 0 || row.actualWastage !== 0);
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">05 · Kho nguyên liệu</p><h1 className="mt-2 text-3xl font-bold tracking-[-0.035em]">Tồn kho & FEFO</h1><p className="mt-2 text-sm text-muted">Theo dõi bơ, nguyên liệu phụ và bao bì dùng cho từng ly.</p></div><InventoryActions batches={batches} /></div>
      <section className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[["Giá trị tồn", formatVnd(inventoryValue), `${batches.length} lô còn tồn`], ["Bơ khả dụng", `${avocadoQty.toLocaleString("vi-VN")} kg`, `${avocado.length} lô`], ["Sắp hết hạn", `${expiring} lô`, "Trong 3 ngày"], ["Nguồn dữ liệu", "Supabase", "Cập nhật theo ledger"]].map(([label, value, note]) => <article key={label} className="rounded-[18px] border bg-surface p-5"><p className="text-xs font-semibold text-muted">{label}</p><p className="mt-4 text-2xl font-bold tabular-nums">{value}</p><p className="mt-2 text-xs text-muted">{note}</p></article>)}
      </section>
      <section className="mt-6 overflow-hidden rounded-[20px] border bg-surface">
        <div className="border-b p-5 sm:px-6"><h2 className="text-lg font-bold">Lô cần ưu tiên</h2><p className="mt-1 text-xs text-muted">Thứ tự FEFO dựa trên hạn dùng sớm nhất.</p></div>
        <div className="hidden grid-cols-[0.85fr_1.2fr_0.55fr_0.55fr_0.55fr_0.65fr_0.65fr] gap-4 border-b bg-surface-soft/70 px-6 py-3 text-xs font-bold text-muted lg:grid"><span>Mã lô</span><span>Nguyên liệu</span><span>Ngày nhập</span><span>Hạn dùng</span><span>Độ chín</span><span>Còn lại</span><span>Ưu tiên</span></div>
        <div className="divide-y">{batches.map((batch) => <article key={batch.id} className="grid gap-3 px-5 py-4 sm:px-6 lg:grid-cols-[0.85fr_1.2fr_0.55fr_0.55fr_0.55fr_0.65fr_0.65fr] lg:items-center"><p className="truncate text-xs font-bold text-primary" title={batch.code}>{batch.code}</p><p className="text-sm font-semibold">{batch.material}</p><p className="text-xs text-muted tabular-nums">{batch.received}</p><p className="text-xs font-bold tabular-nums">{batch.expiry}</p><p className="text-xs">{batch.ripeness}</p><p className="text-sm font-bold tabular-nums">{batch.remaining.toLocaleString("vi-VN")} {batch.unit}</p><span className={`w-fit rounded-full px-2.5 py-1 text-[10px] font-bold ${batch.status === "Gấp" ? "bg-danger/10 text-danger" : batch.status === "Dùng trước" ? "bg-warning/10 text-[#80500e]" : "bg-primary/10 text-primary"}`}>{batch.status}</span></article>)}</div>
      </section>
      <section className="mt-6 grid gap-4 lg:grid-cols-3">{[["Hao hụt tháng", "18,40 kg", "4,8% · Đạt định mức"], ["Chênh lệch kiểm kê", "-2,10 kg", "Kiểm kê 26/07"], ["Giá trị hao hụt", "1.112.000 ₫", "Bơ và trái cây"]].map(([label, value, note]) => <article key={label} className="rounded-[18px] bg-primary-strong p-5 text-white"><p className="text-xs text-[#9fb5a6]">{label}</p><p className="mt-3 text-xl font-bold tabular-nums">{value}</p><p className="mt-2 text-xs text-[#bad75e]">{note}</p></article>)}</section>
      <MonthlyReconciliation periodLabel="07/2026" rows={reconciliationRows} />
    </main>
  );
}
