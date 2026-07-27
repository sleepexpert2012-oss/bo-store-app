"use client";

import { useMemo, useRef, useState } from "react";
import { financeCategories } from "@/data/finance-demo";

export function CashVoucherDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [type, setType] = useState<"Thu" | "Chi">("Chi");
  const options = useMemo(() => financeCategories.filter((item) => item.type === type), [type]);
  const [category, setCategory] = useState("CP-MB-001");
  const selected = financeCategories.find((item) => item.code === category);

  function changeType(next: "Thu" | "Chi") {
    setType(next);
    setCategory(financeCategories.find((item) => item.type === next)?.code ?? "");
  }

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="min-h-12 cursor-pointer rounded-xl bg-primary px-5 text-sm font-bold text-white hover:bg-primary-strong"
      >
        Tạo phiếu thu/chi
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="cash-voucher-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[min(920px,calc(100%-2rem))] overflow-y-auto rounded-[24px] border bg-surface p-0 text-foreground shadow-[0_24px_80px_rgba(20,37,27,0.24)] backdrop:bg-primary-strong/55 backdrop:backdrop-blur-sm"
      >
        <section className="p-5 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-accent">Phân loại chuẩn</p>
              <h2 id="cash-voucher-title" className="mt-1 text-xl font-bold">Tạo phiếu thu/chi</h2>
              <p className="mt-1 max-w-2xl text-xs leading-5 text-muted">Chọn mã có sẵn; tên khoản mục và vị trí trên P&amp;L được hệ thống khóa theo mã.</p>
            </div>
            <button
              type="button"
              aria-label="Đóng biểu mẫu tạo phiếu"
              onClick={() => dialogRef.current?.close()}
              className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl border bg-white text-xl text-muted hover:bg-surface-soft"
            >
              ×
            </button>
          </div>

          <form className="mt-6 grid gap-4 lg:grid-cols-2">
            <fieldset>
              <legend className="text-xs font-semibold">Loại phiếu</legend>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {(["Thu", "Chi"] as const).map((item) => <button key={item} type="button" onClick={() => changeType(item)} className={`min-h-11 cursor-pointer rounded-xl border text-xs font-bold ${type === item ? "border-primary bg-primary text-white" : "bg-white text-muted"}`}>Phiếu {item.toLowerCase()}</button>)}
              </div>
            </fieldset>
            <label className="text-xs font-semibold">Tài khoản quỹ<select className="mt-2 h-11 w-full rounded-xl border bg-white px-3 text-sm outline-none focus:border-primary"><option>Tiền mặt</option><option>Ngân hàng</option></select></label>
            <label className="text-xs font-semibold lg:col-span-2">Mã khoản mục bắt buộc<select value={category} onChange={(event) => setCategory(event.target.value)} className="mt-2 h-11 w-full rounded-xl border bg-white px-3 text-sm font-semibold outline-none focus:border-primary">{options.map((item) => <option key={item.code} value={item.code}>{item.code} · {item.name}</option>)}</select></label>
            <div className="rounded-xl bg-primary/5 p-3 text-xs lg:col-span-2"><span className="font-bold">{selected?.section}</span><span className="text-muted"> · {selected?.section === "Không vào P&L" ? "Chỉ ảnh hưởng dòng tiền/bảng cân đối, không làm sai lợi nhuận kỳ này." : "Tự động tổng hợp vào báo cáo P&L."}</span></div>
            <label className="text-xs font-semibold">Số tiền<input type="number" min="1" step="1000" placeholder="0" className="mt-2 h-11 w-full rounded-xl border px-3 text-sm outline-none focus:border-primary" /></label>
            <label className="text-xs font-semibold">Ngày chứng từ<input type="date" defaultValue="2026-07-27" className="mt-2 h-11 w-full rounded-xl border px-3 text-sm outline-none focus:border-primary" /></label>
            <label className="text-xs font-semibold lg:col-span-2">Diễn giải thêm<textarea rows={3} placeholder="Ghi chú chi tiết; không dùng để phân loại P&L" className="mt-2 w-full rounded-xl border p-3 text-sm outline-none focus:border-primary" /></label>
            <button type="button" className="min-h-11 cursor-pointer rounded-xl bg-primary px-5 text-xs font-bold text-white hover:bg-primary-strong lg:col-span-2">Lưu phiếu {type.toLowerCase()} demo</button>
          </form>
        </section>
      </dialog>
    </>
  );
}
