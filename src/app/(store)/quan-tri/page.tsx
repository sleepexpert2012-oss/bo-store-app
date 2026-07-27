import type { Metadata } from "next";
import { DemoDataCleanup } from "@/features/admin/demo-data-cleanup";
import { hasSupabaseEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Quản trị" };

const users = [
  { name: "Chủ cửa hàng", email: "admin@bostore.vn", role: "Quản trị viên", status: "Hoạt động" },
  { name: "Nhân viên thu ngân", email: "thungan@bostore.vn", role: "Thu ngân", status: "Hoạt động" },
  { name: "Nhân viên kho", email: "kho@bostore.vn", role: "Kho", status: "Hoạt động" },
];

async function getDemoCounts() {
  if (!hasSupabaseEnv()) return { products: 10, materials: 18, boms: 10 };

  const admin = createAdminClient();
  const [products, materials, boms] = await Promise.all([
    admin.from("products").select("id", { count: "exact", head: true }).eq("is_demo", true),
    admin.from("materials").select("id", { count: "exact", head: true }).eq("is_demo", true),
    admin.from("boms").select("id", { count: "exact", head: true }).eq("is_demo", true),
  ]);

  return {
    products: products.count ?? 0,
    materials: materials.count ?? 0,
    boms: boms.count ?? 0,
  };
}

export default async function AdminPage() {
  const supabaseEnabled = hasSupabaseEnv();
  const demoCounts = await getDemoCounts();

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
      <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">11 · Quản trị</p><h1 className="mt-2 text-3xl font-bold">Cài đặt & thanh toán</h1><p className="mt-2 text-sm text-muted">Cấu hình cửa hàng, tài khoản nhận tiền, quyền truy cập và nhật ký.</p></div>
      <section id="nguoi-dung" className="mt-7 scroll-mt-24 grid gap-6 xl:grid-cols-[minmax(0,1fr)_390px]">
        <article className="overflow-hidden rounded-[20px] border bg-surface"><div className="flex items-center justify-between border-b p-5"><div><h2 className="text-lg font-bold">Người dùng</h2><p className="mt-1 text-xs text-muted">3 tài khoản demo</p></div><button className="min-h-10 rounded-lg bg-primary px-4 text-xs font-bold text-white">Thêm người dùng</button></div><div className="divide-y">{users.map((user) => <div key={user.email} className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 p-5"><div><p className="text-sm font-bold">{user.name}</p><p className="mt-1 text-xs text-muted">{user.email}</p></div><div className="text-right"><p className="text-xs font-bold text-primary">{user.role}</p><p className="mt-1 text-[10px] text-muted">{user.status}</p></div></div>)}</div></article>
        <article className="rounded-[20px] border bg-surface p-5"><h2 className="text-lg font-bold">Cài đặt cửa hàng</h2><div className="mt-5 space-y-4"><label className="block text-xs font-semibold">Tên cửa hàng<input defaultValue="Bơ Store" className="mt-2 h-11 w-full rounded-xl border px-3 text-sm outline-none focus:border-primary" /></label><label className="block text-xs font-semibold">Cảnh báo hết hạn trước<input type="number" defaultValue="2" className="mt-2 h-11 w-full rounded-xl border px-3 text-sm outline-none focus:border-primary" /></label><label className="block text-xs font-semibold">Số tiền cho 1 điểm<input type="number" defaultValue="10000" className="mt-2 h-11 w-full rounded-xl border px-3 text-sm outline-none focus:border-primary" /></label><button className="min-h-11 w-full rounded-xl bg-primary text-xs font-bold text-white">Lưu cài đặt</button></div></article>
      </section>
      <section id="tai-khoan-ngan-hang" className="mt-6 scroll-mt-24 rounded-[20px] border bg-surface p-5">
        <div className="flex flex-col justify-between gap-3 border-b pb-5 sm:flex-row sm:items-start">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-accent">Thanh toán thật</p>
            <h2 className="mt-1 text-lg font-bold">Tài khoản nhận thanh toán</h2>
            <p className="mt-1 max-w-2xl text-xs leading-5 text-muted">Gắn tài khoản để POS tạo QR đúng số tiền và nội dung đơn. Khóa API và webhook không được lưu tại đây.</p>
          </div>
          <span className="w-fit rounded-full bg-warning/15 px-3 py-1.5 text-[10px] font-bold text-warning">Chưa có tài khoản mặc định</span>
        </div>

        <div className="mt-5 grid gap-5 xl:grid-cols-[360px_minmax(0,1fr)]">
          <div className="rounded-2xl border border-dashed bg-surface-soft p-5">
            <p className="text-sm font-bold">Chưa gắn tài khoản ngân hàng</p>
            <p className="mt-2 text-xs leading-5 text-muted">Khi cấu hình xong, tài khoản mặc định sẽ được dùng để tạo VietQR tại màn hình bán hàng.</p>
          </div>

          <form className="grid gap-4 rounded-2xl border p-5 sm:grid-cols-2">
            <label className="text-xs font-semibold">Tên hiển thị<input name="displayName" required placeholder="VD: Tài khoản cửa hàng" className="mt-2 h-11 w-full rounded-xl border px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" /></label>
            <label className="text-xs font-semibold">Ngân hàng<select name="bankCode" required defaultValue="" className="mt-2 h-11 w-full rounded-xl border bg-white px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"><option value="" disabled>Chọn ngân hàng</option><option value="MB">MB Bank</option><option value="VCB">Vietcombank</option><option value="TCB">Techcombank</option><option value="ACB">ACB</option><option value="VPB">VPBank</option></select></label>
            <label className="text-xs font-semibold">Số tài khoản<input name="accountNumber" inputMode="numeric" required placeholder="Nhập số tài khoản" className="mt-2 h-11 w-full rounded-xl border px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" /></label>
            <label className="text-xs font-semibold">Tên chủ tài khoản<input name="accountName" required placeholder="NGUYEN VAN A" className="mt-2 h-11 w-full rounded-xl border px-3 text-sm uppercase outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" /></label>
            <label className="flex min-h-11 items-center gap-3 text-xs font-semibold sm:col-span-2"><input type="checkbox" name="isDefault" defaultChecked className="size-4 accent-primary" />Dùng làm tài khoản nhận tiền mặc định</label>
            <div className="rounded-xl bg-warning/10 px-3 py-2 text-[10px] font-semibold leading-4 text-warning sm:col-span-2">Biểu mẫu đã sẵn sàng về giao diện. Cần kết nối Supabase và nhà cung cấp đối soát trước khi nút lưu được bật.</div>
            <button type="button" disabled className="min-h-11 rounded-xl bg-primary px-5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-45 sm:col-span-2">Thêm tài khoản ngân hàng</button>
          </form>
        </div>
      </section>
      <DemoDataCleanup counts={demoCounts} enabled={supabaseEnabled} />
      <section className="mt-6 rounded-[20px] border bg-surface p-5"><h2 className="text-lg font-bold">Nhật ký gần đây</h2><div className="mt-4 divide-y">{["Cập nhật BOM LY-BO-01 v1", "Hoàn tất đơn POS-0727-028", "Ghi hao hụt lô BO-260725-C", "Nhận đơn PO-260725-02"].map((action, index) => <div key={action} className="flex justify-between gap-4 py-3 text-xs"><span className="font-semibold">{action}</span><span className="text-muted">{11 - index}:2{index} · admin@bostore.vn</span></div>)}</div></section>
    </main>
  );
}
