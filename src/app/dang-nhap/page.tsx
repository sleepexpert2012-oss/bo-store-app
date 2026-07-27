import type { Metadata } from "next";
import { LeafIcon } from "@/components/icons";
import { LoginForm } from "@/features/auth/login-form";

export const metadata: Metadata = {
  title: "Đăng nhập",
};

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden bg-primary-strong p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-16">
        <div className="absolute -right-24 top-20 size-96 rounded-full border-[60px] border-white/5" />
        <div className="relative flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-2xl bg-accent text-primary-strong">
            <LeafIcon className="size-7" />
          </span>
          <span className="text-xl font-bold">Bơ Store</span>
        </div>
        <div className="relative max-w-xl">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#bad75e]">Tươi mỗi ngày</p>
          <h1 className="mt-5 text-5xl font-bold leading-[1.12] tracking-[-0.045em] xl:text-6xl">
            Bán đúng lô. Giữ đúng chất lượng.
          </h1>
          <p className="mt-6 max-w-lg text-base leading-8 text-[#c9d8ce]">
            Một nơi để quản lý bán hàng, độ chín, hạn dùng, tồn kho và hao hụt của cửa hàng bơ.
          </p>
        </div>
        <p className="relative text-xs font-medium text-[#91a99a]">Bơ Store · Quản lý bán lẻ bơ tươi</p>
      </section>

      <section className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md rounded-[28px] border bg-surface p-6 shadow-[0_24px_70px_rgba(23,59,40,0.1)] sm:p-9">
          <div className="flex items-center gap-3 lg:hidden">
            <span className="grid size-11 place-items-center rounded-2xl bg-primary text-white">
              <LeafIcon className="size-6" />
            </span>
            <span className="text-lg font-bold text-primary-strong">Bơ Store</span>
          </div>
          <p className="mt-8 text-xs font-bold uppercase tracking-[0.14em] text-accent lg:mt-0">Chào mừng trở lại</p>
          <h2 className="mt-2 text-3xl font-bold tracking-[-0.035em]">Đăng nhập cửa hàng</h2>
          <p className="mt-3 text-sm leading-6 text-muted">
            Dùng tài khoản được quản trị viên cấp để bắt đầu ca làm việc.
          </p>
          <LoginForm />
        </div>
      </section>
    </main>
  );
}
