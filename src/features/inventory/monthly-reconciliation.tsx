"use client";

import { formatQuantity, formatVnd } from "@/lib/format";

export type ReconciliationRow = {
  sku: string; name: string; unit: string; theoreticalClosing: number; actualClosing: number;
  actualWastage: number; wastagePercent: number; normPercent: number; overLimitValue: number;
  status: "dat" | "vuot_dinh_muc";
};

export function MonthlyReconciliation({ periodLabel, rows }: { periodLabel: string; rows: ReconciliationRow[] }) {
  function exportCsv() {
    const header = ["Mã", "Nguyên liệu", "ĐVT", "Tồn lý thuyết", "Tồn thực tế", "Hao hụt", "Tỷ lệ %", "Định mức %", "Giá trị vượt", "Kết quả"];
    const body = rows.map((row) => [row.sku, row.name, row.unit, row.theoreticalClosing, row.actualClosing, row.actualWastage, row.wastagePercent.toFixed(2), row.normPercent.toFixed(2), row.overLimitValue, row.status === "dat" ? "Đạt" : "Vượt định mức"]);
    const csv = [header, ...body].map((line) => line.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `doi-soat-kho-${periodLabel.replaceAll("/", "-")}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const exceeded = rows.filter((row) => row.status === "vuot_dinh_muc");
  const overValue = rows.reduce((sum, row) => sum + row.overLimitValue, 0);

  return (
    <section className="mt-6 overflow-hidden rounded-[20px] border bg-surface" aria-labelledby="reconciliation-title">
      <div className="flex flex-col justify-between gap-3 border-b p-5 sm:flex-row sm:items-end sm:px-6">
        <div>
          <h2 id="reconciliation-title" className="text-lg font-bold">Đối soát hao hụt tháng {periodLabel}</h2>
          <p className="mt-1 text-xs text-muted">Tính từ ledger: tồn đầu + mua + sản xuất vào − bán − sản xuất ra − xuất khác, đối chiếu tồn thực tế.</p>
        </div>
        <button onClick={exportCsv} disabled={rows.length === 0} className="min-h-11 cursor-pointer rounded-xl border px-4 text-xs font-bold text-primary hover:bg-surface-soft disabled:cursor-not-allowed disabled:opacity-40">Xuất CSV đối soát</button>
      </div>
      <div className="grid gap-3 border-b bg-surface-soft/60 p-4 sm:grid-cols-3 sm:px-6">
        <p className="text-xs text-muted">Vật tư đối soát <strong className="ml-1 text-base text-foreground">{rows.length}</strong></p>
        <p className="text-xs text-muted">Vượt định mức <strong className="ml-1 text-base text-danger">{exceeded.length}</strong></p>
        <p className="text-xs text-muted">Giá trị vượt <strong className="ml-1 text-base text-foreground">{formatVnd(overValue)}</strong></p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-xs">
          <thead className="border-b bg-surface-soft/40 text-muted"><tr><th className="px-6 py-3">Nguyên liệu</th><th className="px-3 py-3 text-right">Lý thuyết</th><th className="px-3 py-3 text-right">Thực tế</th><th className="px-3 py-3 text-right">Hao hụt</th><th className="px-3 py-3 text-right">Tỷ lệ / định mức</th><th className="px-3 py-3 text-right">Giá trị vượt</th><th className="px-6 py-3 text-right">Kết quả</th></tr></thead>
          <tbody className="divide-y">
            {rows.length === 0 ? <tr><td colSpan={7} className="px-6 py-8 text-center text-sm text-muted">Chưa có dữ liệu ledger trong kỳ.</td></tr> : rows.map((row) => (
              <tr key={row.sku}>
                <td className="px-6 py-4"><strong className="block text-sm">{row.name}</strong><span className="mt-1 block text-muted">{row.sku}</span></td>
                <td className="px-3 py-4 text-right tabular-nums">{formatQuantity(row.theoreticalClosing, row.unit)}</td>
                <td className="px-3 py-4 text-right font-semibold tabular-nums">{formatQuantity(row.actualClosing, row.unit)}</td>
                <td className="px-3 py-4 text-right tabular-nums">{formatQuantity(row.actualWastage, row.unit)}</td>
                <td className="px-3 py-4 text-right font-semibold tabular-nums">{row.wastagePercent.toFixed(2)}% / {row.normPercent.toFixed(2)}%</td>
                <td className="px-3 py-4 text-right tabular-nums">{formatVnd(row.overLimitValue)}</td>
                <td className="px-6 py-4 text-right"><span className={`rounded-full px-2.5 py-1 font-bold ${row.status === "dat" ? "bg-primary/10 text-primary" : "bg-danger/10 text-danger"}`}>{row.status === "dat" ? "Đạt" : "Vượt"}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
