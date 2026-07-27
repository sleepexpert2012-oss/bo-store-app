"use client";

import { useActionState, useState } from "react";
import {
  cleanupDemoData,
  type DemoCleanupState,
} from "@/features/admin/demo-data-actions";

type DemoCounts = {
  products: number;
  materials: number;
  boms: number;
};

const initialState: DemoCleanupState = { status: "idle", message: "" };
const confirmationText = "XOA DU LIEU DEMO";

export function DemoDataCleanup({
  counts,
  enabled,
}: {
  counts: DemoCounts;
  enabled: boolean;
}) {
  const [confirmation, setConfirmation] = useState("");
  const [state, action, pending] = useActionState(cleanupDemoData, initialState);
  const total = counts.products + counts.materials + counts.boms;
  const canDelete = enabled && total > 0 && confirmation === confirmationText && !pending;

  return (
    <section className="mt-6 rounded-[20px] border border-danger/30 bg-surface p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-danger">Vùng nguy hiểm</p>
          <h2 className="mt-1 text-lg font-bold">Xóa dữ liệu demo</h2>
          <p className="mt-1 max-w-2xl text-xs leading-5 text-muted">
            Dọn dữ liệu mẫu trước khi nhập dữ liệu vận hành thật. Người dùng, tài khoản ngân hàng,
            cài đặt cửa hàng và dữ liệu không mang cờ demo sẽ được giữ nguyên.
          </p>
        </div>
        <span className="w-fit rounded-full bg-danger/10 px-3 py-1.5 text-[10px] font-bold text-danger">
          {total} bản ghi demo
        </span>
      </div>

      <dl className="mt-5 grid gap-3 sm:grid-cols-3">
        {[
          ["Sản phẩm", counts.products],
          ["Nguyên vật liệu", counts.materials],
          ["BOM", counts.boms],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-xl border bg-surface-soft p-4">
            <dt className="text-[10px] font-semibold text-muted">{label}</dt>
            <dd className="mt-1 text-xl font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <form action={action} className="mt-5 rounded-2xl border border-danger/20 bg-danger/5 p-4">
        <label htmlFor="demo-cleanup-confirmation" className="block text-xs font-semibold">
          Nhập <strong>{confirmationText}</strong> để xác nhận
        </label>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          <input
            id="demo-cleanup-confirmation"
            name="confirmation"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value.toUpperCase())}
            autoComplete="off"
            disabled={!enabled || pending || total === 0}
            className="h-11 min-w-0 flex-1 rounded-xl border bg-white px-3 text-sm font-semibold outline-none focus:border-danger focus:ring-4 focus:ring-danger/10 disabled:cursor-not-allowed disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!canDelete}
            className="min-h-11 cursor-pointer rounded-xl bg-danger px-5 text-xs font-bold text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {pending ? "Đang xóa an toàn..." : "Xóa dữ liệu demo"}
          </button>
        </div>
        {!enabled && (
          <p className="mt-3 text-[10px] font-semibold leading-4 text-warning">
            Chức năng sẽ được bật khi dự án kết nối Supabase.
          </p>
        )}
        {enabled && total === 0 && (
          <p className="mt-3 text-[10px] font-semibold leading-4 text-primary">
            Không còn dữ liệu demo trong cơ sở dữ liệu.
          </p>
        )}
        {state.message && (
          <p
            role="status"
            className={`mt-3 rounded-xl px-3 py-2 text-xs font-semibold leading-5 ${
              state.status === "success" ? "bg-primary/10 text-primary" : "bg-danger/10 text-danger"
            }`}
          >
            {state.message}
          </p>
        )}
      </form>
    </section>
  );
}
