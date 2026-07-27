"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { settleDebt } from "@/features/partners/actions";
import { formatVnd } from "@/lib/format";

export type DebtView = {
  id: string;
  party: string;
  kind: "Phải thu" | "Phải trả";
  remaining: number;
  due: string;
  status: string;
};

export function DebtList({ debts }: { debts: DebtView[] }) {
  const router = useRouter();
  const [method, setMethod] = useState<"cash" | "transfer" | "qr">("transfer");
  const [pendingId, setPendingId] = useState("");
  const [message, setMessage] = useState("");

  async function pay(debt: DebtView) {
    const verb = debt.kind === "Phải thu" ? "thu đủ" : "thanh toán đủ";
    if (!window.confirm(`Xác nhận ${verb} ${formatVnd(debt.remaining)} cho ${debt.party}?`)) return;
    setPendingId(debt.id);
    const result = await settleDebt({
      requestId: crypto.randomUUID(),
      debtId: debt.id,
      amount: debt.remaining,
      paymentMethod: method,
    });
    setPendingId("");
    setMessage(result.message);
    if (result.ok) router.refresh();
  }

  return (
    <section className="mt-6 overflow-hidden rounded-[20px] border bg-surface">
      <div className="flex flex-col justify-between gap-3 border-b p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold">Công nợ đang mở</h2>
          <p className="mt-1 text-xs text-muted">Thu khách hàng hoặc trả nhà cung cấp; giao dịch thanh toán không ghi trùng P&amp;L.</p>
        </div>
        <label className="text-xs font-semibold">Qua
          <select value={method} onChange={(event) => setMethod(event.target.value as typeof method)} className="ml-2 h-10 rounded-lg border bg-white px-3">
            <option value="transfer">Chuyển khoản</option>
            <option value="cash">Tiền mặt</option>
            <option value="qr">QR</option>
          </select>
        </label>
      </div>
      {message ? <p role="status" className="m-4 rounded-xl bg-primary/10 p-3 text-xs font-semibold text-primary">{message}</p> : null}
      <div className="divide-y">
        {debts.length === 0 ? <p className="p-6 text-center text-sm text-muted">Không còn công nợ cần xử lý.</p> : debts.map((debt) => (
          <article key={debt.id} className="grid gap-3 p-5 md:grid-cols-[minmax(0,1fr)_120px_140px_auto] md:items-center">
            <div>
              <p className="text-sm font-bold">{debt.party}</p>
              <p className="mt-1 text-xs text-muted">{debt.kind} · Hạn {debt.due}</p>
            </div>
            <span className={`w-fit rounded-full px-2.5 py-1 text-[10px] font-bold ${debt.kind === "Phải thu" ? "bg-primary/10 text-primary" : "bg-warning/10 text-[#80500e]"}`}>{debt.status}</span>
            <p className="text-sm font-bold tabular-nums">{formatVnd(debt.remaining)}</p>
            <button disabled={pendingId === debt.id} onClick={() => pay(debt)} className="min-h-10 cursor-pointer rounded-lg border px-3 text-xs font-bold text-primary hover:bg-primary/5 disabled:cursor-wait disabled:opacity-45">
              {pendingId === debt.id ? "Đang ghi quỹ..." : debt.kind === "Phải thu" ? "Thu đủ" : "Trả đủ"}
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
