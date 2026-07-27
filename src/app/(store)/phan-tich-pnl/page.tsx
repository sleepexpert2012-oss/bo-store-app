import type { Metadata } from "next";
import Link from "next/link";
import { pnlLines, pnlTrend } from "@/data/finance-demo";
import { formatVnd } from "@/lib/format";

export const metadata: Metadata = { title: "Phân tích P&L" };

const expenses = [
  ["Lương & nhân công", 28.5],
  ["Mặt bằng", 24],
  ["Điện nước", 7.6],
  ["Marketing", 5.2],
  ["Vận chuyển", 4.8],
  ["Khác", 2.5],
] as const;

const netRevenue = pnlLines.find((line) => line.code === "DT")?.amount ?? 1;
const totalOperatingExpenses = expenses.reduce((total, [, amount]) => total + amount, 0);

export default function PnlPage() {
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">09 · Hiệu quả kinh doanh</p><h1 className="mt-2 text-3xl font-bold">Phân tích P&amp;L</h1><p className="mt-2 text-sm text-muted">Doanh thu → giá vốn BOM → lợi nhuận gộp → chi phí vận hành → lợi nhuận.</p></div>
        <div className="flex gap-2"><button className="min-h-11 rounded-xl border bg-white px-4 text-xs font-bold">Tháng 07/2026</button><Link href="/tai-chinh" className="flex min-h-11 items-center rounded-xl bg-primary px-4 text-xs font-bold text-white">Mở Sổ quỹ</Link></div>
      </div>

      <section className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Doanh thu thuần", 286_400_000, "100%"],
          ["Lợi nhuận gộp", 181_600_000, "Biên gộp 63,4%"],
          ["Chi phí vận hành", 72_600_000, "25,3% doanh thu"],
          ["Lợi nhuận hoạt động", 109_000_000, "Biên ròng 38,1%"],
        ].map(([label, amount, note], index) => <article key={String(label)} className={`rounded-[18px] border p-5 ${index === 3 ? "border-primary bg-primary text-white" : "bg-surface"}`}><p className={`text-xs font-semibold ${index === 3 ? "text-white/70" : "text-muted"}`}>{label}</p><p className="mt-4 text-xl font-bold tabular-nums">{formatVnd(Number(amount))}</p><p className={`mt-2 text-xs ${index === 3 ? "text-accent" : "text-muted"}`}>{note}</p></article>)}
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)]">
        <article className="overflow-hidden rounded-[20px] border bg-surface">
          <div className="border-b p-5"><h2 className="text-lg font-bold">Báo cáo lãi lỗ</h2><p className="mt-1 text-xs text-muted">Đơn vị tính: VNĐ · Cơ sở dồn tích quản trị</p></div>
          <div className="divide-y">
            {pnlLines.map((line) => {
              const revenueShare = (Math.abs(line.amount) / netRevenue) * 100;
              return (
                <div key={line.code} className={`grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-3 px-5 py-3.5 text-sm sm:grid-cols-[88px_minmax(0,1fr)_auto] ${line.strong ? "bg-surface-soft/70 font-bold" : ""}`}>
                  <span className="text-[10px] font-bold text-muted">{line.code}</span>
                  <span className={line.level ? "pl-3 text-muted" : ""}>{line.name}</span>
                  <div className="text-right">
                    <span className={`font-bold tabular-nums ${line.amount < 0 ? "text-danger" : line.strong ? "text-primary" : ""}`}>
                      {line.amount < 0 ? "−" : ""}{formatVnd(Math.abs(line.amount))}
                    </span>
                    <span className="ml-2 inline-flex rounded-full bg-surface-soft px-2 py-1 text-[10px] font-bold tabular-nums text-muted">
                      {revenueShare.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}% DT
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </article>
        <article className="rounded-[20px] border bg-surface p-5">
          <h2 className="text-lg font-bold">Cơ cấu chi phí vận hành</h2><p className="mt-1 text-xs text-muted">Tổng {totalOperatingExpenses.toLocaleString("vi-VN")} triệu đồng · 100%</p>
          <div className="mt-6 space-y-4">
            {expenses.map(([name, amount]) => {
              const expenseShare = (amount / totalOperatingExpenses) * 100;
              return (
                <div key={name}>
                  <div className="mb-2 flex justify-between gap-3 text-xs">
                    <span className="font-semibold">{name}</span>
                    <span className="shrink-0 font-bold tabular-nums">
                      {amount.toLocaleString("vi-VN")} tr
                      <span className="ml-2 text-primary">{expenseShare.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%</span>
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-surface-soft">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${expenseShare}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </article>
      </section>

      <section className="mt-6 rounded-[20px] border bg-surface p-5 sm:p-6">
        <div><h2 className="text-lg font-bold">Xu hướng doanh thu & lợi nhuận</h2><p className="mt-1 text-xs text-muted">6 tháng gần nhất · đơn vị triệu đồng</p></div>
        <div className="mt-7 grid h-60 grid-cols-6 items-end gap-3 border-b border-l px-3">{pnlTrend.map((item) => <div key={item.month} className="flex h-full items-end justify-center gap-1"><div className="w-2/5 rounded-t bg-primary/30" style={{ height: `${(item.revenue / 320) * 100}%` }} title={`Doanh thu ${item.revenue} triệu`} /><div className="w-2/5 rounded-t bg-accent" style={{ height: `${(item.profit / 320) * 100}%` }} title={`Lợi nhuận ${item.profit} triệu`} /></div>)}</div>
        <div className="mt-3 grid grid-cols-6 text-center text-[10px] font-bold text-muted">{pnlTrend.map((item) => <span key={item.month}>{item.month}</span>)}</div>
        <div className="mt-4 flex gap-5 text-[10px] font-semibold text-muted"><span className="flex items-center gap-2"><i className="size-2.5 rounded-sm bg-primary/30" />Doanh thu</span><span className="flex items-center gap-2"><i className="size-2.5 rounded-sm bg-accent" />Lợi nhuận</span></div>
      </section>

      <aside className="mt-6 rounded-[18px] border border-warning/30 bg-warning/10 p-4 text-xs leading-5"><strong>Quy tắc dữ liệu:</strong> mua NVL nhập kho và mua tài sản không đi thẳng vào chi phí P&amp;L. Giá vốn được ghi nhận khi bán theo BOM; phiếu thu/chi chỉ tổng hợp theo mã khoản mục chuẩn.</aside>
    </main>
  );
}
