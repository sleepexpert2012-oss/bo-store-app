import type { Metadata } from "next";
import { requireProfile } from "@/features/auth/session";
import { DebtList } from "@/features/partners/debt-list";
import { formatVnd } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Đối tác" };

export default async function PartnersPage() {
  await requireProfile();
  const admin = createAdminClient();
  const [{ data: suppliers }, { data: customers }, { data: debts }] = await Promise.all([
    admin.from("suppliers").select("id, code, name, phone").eq("is_active", true).order("name"),
    admin.from("customers").select("id, name, phone, type, loyalty_points").eq("is_active", true).order("name"),
    admin.from("debts").select("id, party_type, party_id, remaining_amount, due_date, status").gt("remaining_amount", 0).order("due_date"),
  ]);
  const supplierById = new Map((suppliers ?? []).map((item) => [item.id, item.name]));
  const customerById = new Map((customers ?? []).map((item) => [item.id, item.name]));
  const supplierDebt = new Map<string, number>();
  const customerDebt = new Map<string, number>();
  for (const debt of debts ?? []) {
    const target = debt.party_type === "supplier" ? supplierDebt : customerDebt;
    target.set(debt.party_id, (target.get(debt.party_id) ?? 0) + debt.remaining_amount);
  }
  const debtViews = (debts ?? []).map((debt) => ({
    id: debt.id,
    party: debt.party_type === "supplier" ? supplierById.get(debt.party_id) ?? "Nhà cung cấp" : customerById.get(debt.party_id) ?? "Khách hàng",
    kind: debt.party_type === "supplier" ? "Phải trả" as const : "Phải thu" as const,
    remaining: debt.remaining_amount,
    due: debt.due_date ? new Intl.DateTimeFormat("vi-VN").format(new Date(`${debt.due_date}T00:00:00`)) : "chưa đặt",
    status: debt.status === "partial" ? "Một phần" : debt.status === "overdue" ? "Quá hạn" : "Chưa thanh toán",
  }));

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">07 · Đối tác</p>
        <h1 className="mt-2 text-3xl font-bold">Nhà cung cấp & khách hàng</h1>
        <p className="mt-2 text-sm text-muted">Thông tin đối tác và công nợ lấy trực tiếp từ Supabase.</p>
      </div>
      <section className="mt-7 grid gap-6 xl:grid-cols-2">
        <article className="overflow-hidden rounded-[20px] border bg-surface">
          <div className="border-b p-5"><h2 className="text-lg font-bold">Nhà cung cấp</h2><p className="mt-1 text-xs text-muted">{suppliers?.length ?? 0} đơn vị đang hoạt động</p></div>
          <div className="divide-y">{(suppliers ?? []).map((supplier) => <div key={supplier.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 p-5"><div><p className="text-sm font-bold">{supplier.name}</p><p className="mt-1 text-xs text-muted">{supplier.code}</p><p className="mt-2 text-xs font-medium">{supplier.phone || "Chưa có số điện thoại"}</p></div><div className="text-right"><p className="text-[10px] font-semibold text-muted">Còn phải trả</p><p className={`mt-1 text-sm font-bold tabular-nums ${(supplierDebt.get(supplier.id) ?? 0) > 0 ? "text-warning" : "text-primary"}`}>{formatVnd(supplierDebt.get(supplier.id) ?? 0)}</p></div></div>)}</div>
        </article>
        <article className="overflow-hidden rounded-[20px] border bg-surface">
          <div className="border-b p-5"><h2 className="text-lg font-bold">Khách hàng</h2><p className="mt-1 text-xs text-muted">{customers?.length ?? 0} khách đang hoạt động</p></div>
          <div className="divide-y">{(customers ?? []).map((customer) => <div key={customer.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 p-5"><div><p className="text-sm font-bold">{customer.name}</p><p className="mt-1 text-xs text-muted">{customer.phone} · {customer.type === "wholesale" ? "Khách sỉ" : "Khách lẻ"}</p><p className="mt-2 text-xs font-bold text-primary">{customer.loyalty_points} điểm</p></div><div className="text-right"><p className="text-[10px] font-semibold text-muted">Còn phải thu</p><p className="mt-1 text-sm font-bold tabular-nums">{formatVnd(customerDebt.get(customer.id) ?? 0)}</p></div></div>)}</div>
        </article>
      </section>
      <DebtList debts={debtViews} />
    </main>
  );
}
