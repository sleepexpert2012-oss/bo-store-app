import type { Metadata } from "next";
import Link from "next/link";
import { demoCashTransactions } from "@/data/operations-demo";
import { CashVoucherDialog } from "@/features/finance/cash-voucher-form";
import { formatVnd } from "@/lib/format";

export const metadata: Metadata = { title: "Sổ quỹ" };

export default function FinancePage() {
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">08 · Dòng tiền</p><h1 className="mt-2 text-3xl font-bold">Sổ quỹ</h1><p className="mt-2 text-sm text-muted">Theo dõi tiền mặt, ngân hàng và lập phiếu thu/chi theo mã khoản mục chuẩn.</p></div><div className="flex flex-wrap gap-2"><Link href="/doi-tac" className="flex min-h-12 items-center rounded-xl border bg-white px-5 text-sm font-bold text-primary">Xem công nợ đối tác</Link><Link href="/phan-tich-pnl" className="flex min-h-12 items-center rounded-xl border bg-white px-5 text-sm font-bold text-primary">Xem P&amp;L</Link><CashVoucherDialog /></div></div>
      <section className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[["Số dư đầu ngày", "60.509.000 ₫", "Tiền mặt + ngân hàng"], ["Tổng thu hôm nay", "522.000 ₫", "3 phiếu thu"], ["Tổng chi hôm nay", "2.341.000 ₫", "2 phiếu chi"], ["Số dư hiện tại", "58.690.000 ₫", "Tiền mặt 18,65 tr · NH 40,04 tr"]].map(([label, value, note], index) => <article key={label} className={`rounded-[18px] border p-5 ${index === 3 ? "border-primary bg-primary text-white" : "bg-surface"}`}><p className={`text-xs font-semibold ${index === 3 ? "text-white/70" : "text-muted"}`}>{label}</p><p className="mt-4 text-xl font-bold tabular-nums">{value}</p><p className={`mt-2 text-xs ${index === 3 ? "text-accent" : "text-muted"}`}>{note}</p></article>)}</section>
      <section className="mt-6 overflow-hidden rounded-[20px] border bg-surface">
        <div className="flex flex-col justify-between gap-3 border-b p-5 sm:flex-row sm:items-end"><div><h2 className="text-lg font-bold">Giao dịch quỹ hôm nay</h2><p className="mt-1 text-xs text-muted">Phiếu thu và phiếu chi của tiền mặt, ngân hàng</p></div><div className="flex gap-2 text-[10px] font-bold"><span className="rounded-full bg-primary/10 px-3 py-1.5 text-primary">Thu +522.000 ₫</span><span className="rounded-full bg-danger/10 px-3 py-1.5 text-danger">Chi −2.341.000 ₫</span></div></div>
        <div className="hidden grid-cols-[120px_minmax(0,1.3fr)_0.8fr_0.8fr_auto] gap-4 border-b bg-surface-soft/70 px-5 py-3 text-xs font-bold text-muted lg:grid"><span>Mã phiếu</span><span>Khoản mục & diễn giải</span><span>Tài khoản</span><span>Thời gian</span><span>Số tiền</span></div>
        <div className="divide-y">{demoCashTransactions.map((item) => <article key={item.code} className="grid gap-3 p-4 sm:px-5 lg:grid-cols-[120px_minmax(0,1.3fr)_0.8fr_0.8fr_auto] lg:items-center"><p className="text-xs font-bold text-primary">{item.code}</p><div><p className="text-sm font-bold">{item.category}</p><p className="mt-1 text-xs text-muted">{item.note}</p></div><p className="text-xs font-semibold">{item.account}</p><p className="text-xs text-muted">{item.time} · 27/07/2026</p><p className={`text-sm font-bold tabular-nums ${item.type === "Thu" ? "text-primary" : "text-danger"}`}>{item.type === "Thu" ? "+" : "−"}{formatVnd(item.amount)}</p></article>)}</div>
      </section>
    </main>
  );
}
