import type { Metadata } from "next";
import Link from "next/link";
import { requireProfile } from "@/features/auth/session";
import { CashVoucherDialog, type FinanceCategoryOption } from "@/features/finance/cash-voucher-form";
import { formatVnd } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Sổ quỹ" };

const pnlSectionLabels: Record<string, string> = {
  revenue: "Doanh thu",
  cogs: "Giá vốn",
  operating_expense: "Chi phí vận hành",
  other_income: "Thu nhập khác",
  other_expense: "Chi phí khác",
  non_pnl: "Không vào P&L",
};

export default async function FinancePage() {
  await requireProfile();
  const admin = createAdminClient();
  const [{ data: categories }, { data: transactions }] = await Promise.all([
    admin.from("finance_categories").select("id, code, name, transaction_type, pnl_section").eq("is_active", true).order("sort_order"),
    admin.from("cash_transactions").select("id, type, account, amount, note, document_date, created_at, finance_category_id").order("document_date", { ascending: false }).order("created_at", { ascending: false }).limit(200),
  ]);
  const categoryById = new Map((categories ?? []).map((category) => [category.id, category]));
  const categoryOptions: FinanceCategoryOption[] = (categories ?? []).map((category) => ({
    id: category.id,
    code: category.code,
    name: category.name,
    type: category.transaction_type as "thu" | "chi",
    section: pnlSectionLabels[category.pnl_section] ?? category.pnl_section,
  }));
  const today = "2026-07-27";
  const all = transactions ?? [];
  const todayTransactions = all.filter((item) => item.document_date === today);
  const net = (items: typeof all) => items.reduce((sum, item) => sum + (item.type === "thu" ? Number(item.amount) : -Number(item.amount)), 0);
  const opening = net(all.filter((item) => item.document_date < today));
  const todayIncome = todayTransactions.filter((item) => item.type === "thu").reduce((sum, item) => sum + Number(item.amount), 0);
  const todayExpense = todayTransactions.filter((item) => item.type === "chi").reduce((sum, item) => sum + Number(item.amount), 0);
  const currentBalance = net(all);
  const cashBalance = net(all.filter((item) => item.account === "cash"));
  const bankBalance = net(all.filter((item) => item.account === "bank"));

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">08 · Dòng tiền</p><h1 className="mt-2 text-3xl font-bold">Sổ quỹ</h1><p className="mt-2 text-sm text-muted">Theo dõi tiền mặt, ngân hàng và lập phiếu thu/chi theo mã khoản mục chuẩn.</p></div>
        <div className="flex flex-wrap gap-2"><Link href="/doi-tac" className="flex min-h-12 items-center rounded-xl border bg-white px-5 text-sm font-bold text-primary">Xem công nợ đối tác</Link><Link href="/phan-tich-pnl" className="flex min-h-12 items-center rounded-xl border bg-white px-5 text-sm font-bold text-primary">Xem P&amp;L</Link><CashVoucherDialog categories={categoryOptions} /></div>
      </div>
      <section className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Số dư đầu ngày", formatVnd(opening), "Tiền mặt + ngân hàng"],
          ["Tổng thu hôm nay", formatVnd(todayIncome), `${todayTransactions.filter((item) => item.type === "thu").length} phiếu thu`],
          ["Tổng chi hôm nay", formatVnd(todayExpense), `${todayTransactions.filter((item) => item.type === "chi").length} phiếu chi`],
          ["Số dư hiện tại", formatVnd(currentBalance), `Tiền mặt ${formatVnd(cashBalance)} · NH ${formatVnd(bankBalance)}`],
        ].map(([label, value, note], index) => <article key={label} className={`rounded-[18px] border p-5 ${index === 3 ? "border-primary bg-primary text-white" : "bg-surface"}`}><p className={`text-xs font-semibold ${index === 3 ? "text-white/70" : "text-muted"}`}>{label}</p><p className="mt-4 text-xl font-bold tabular-nums">{value}</p><p className={`mt-2 text-xs ${index === 3 ? "text-accent" : "text-muted"}`}>{note}</p></article>)}
      </section>
      <section className="mt-6 overflow-hidden rounded-[20px] border bg-surface">
        <div className="flex flex-col justify-between gap-3 border-b p-5 sm:flex-row sm:items-end">
          <div><h2 className="text-lg font-bold">Giao dịch quỹ</h2><p className="mt-1 text-xs text-muted">Dữ liệu tiền mặt và ngân hàng đã ghi trên Supabase</p></div>
          <div className="flex gap-2 text-[10px] font-bold"><span className="rounded-full bg-primary/10 px-3 py-1.5 text-primary">Thu +{formatVnd(todayIncome)}</span><span className="rounded-full bg-danger/10 px-3 py-1.5 text-danger">Chi −{formatVnd(todayExpense)}</span></div>
        </div>
        <div className="hidden grid-cols-[120px_minmax(0,1.3fr)_0.8fr_0.8fr_auto] gap-4 border-b bg-surface-soft/70 px-5 py-3 text-xs font-bold text-muted lg:grid"><span>Mã phiếu</span><span>Khoản mục & diễn giải</span><span>Tài khoản</span><span>Ngày chứng từ</span><span>Số tiền</span></div>
        <div className="divide-y">
          {all.length === 0 ? <p className="p-8 text-center text-sm text-muted">Chưa có giao dịch quỹ.</p> : all.map((item) => {
            const category = categoryById.get(item.finance_category_id);
            const code = `${item.type === "thu" ? "PT" : "PC"}-${item.document_date.replaceAll("-", "")}-${item.id.slice(0, 4).toUpperCase()}`;
            return <article key={item.id} className="grid gap-3 p-4 sm:px-5 lg:grid-cols-[120px_minmax(0,1.3fr)_0.8fr_0.8fr_auto] lg:items-center"><p className="text-xs font-bold text-primary">{code}</p><div><p className="text-sm font-bold">{category?.code} · {category?.name ?? "Khoản mục"}</p><p className="mt-1 text-xs text-muted">{item.note || pnlSectionLabels[category?.pnl_section ?? ""] || "Không có diễn giải"}</p></div><p className="text-xs font-semibold">{item.account === "cash" ? "Tiền mặt" : "Ngân hàng"}</p><p className="text-xs text-muted">{new Intl.DateTimeFormat("vi-VN").format(new Date(`${item.document_date}T00:00:00+07:00`))}</p><p className={`text-sm font-bold tabular-nums ${item.type === "thu" ? "text-primary" : "text-danger"}`}>{item.type === "thu" ? "+" : "−"}{formatVnd(Number(item.amount))}</p></article>;
          })}
        </div>
      </section>
    </main>
  );
}
