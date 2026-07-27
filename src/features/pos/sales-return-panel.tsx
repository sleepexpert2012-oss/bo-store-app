"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { returnSalesOrder } from "@/features/pos/actions";
import { formatVnd } from "@/lib/format";

export type ReturnableOrder = {
  id: string;
  code: string;
  createdAt: string;
  total: number;
  paymentMethod: "cash" | "transfer" | "qr" | "debt";
  items: {
    id: string;
    name: string;
    soldQuantity: number;
    returnedQuantity: number;
    unitPrice: number;
  }[];
};

export function SalesReturnPanel({ orders }: { orders: ReturnableOrder[] }) {
  const router = useRouter();
  const [openOrderId, setOpenOrderId] = useState("");
  const [reason, setReason] = useState("");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const order = orders.find((item) => item.id === openOrderId);

  function selectOrder(orderId: string) {
    setOpenOrderId(orderId);
    setReason("");
    setQuantities({});
    setMessage("");
  }

  async function submitReturn() {
    if (!order) return;
    const lines = order.items.flatMap((item) => {
      const quantity = quantities[item.id] ?? 0;
      return quantity > 0 ? [{ salesOrderItemId: item.id, quantity }] : [];
    });
    setPending(true);
    const result = await returnSalesOrder({
      requestId: crypto.randomUUID(),
      salesOrderId: order.id,
      refundMethod: order.paymentMethod,
      reason,
      lines,
    });
    setPending(false);
    setMessage(result.message);
    if (result.ok) {
      setQuantities({});
      setReason("");
      router.refresh();
    }
  }

  return (
    <section className="border-t bg-surface-soft p-4 sm:p-6 lg:p-7" aria-labelledby="returns-title">
      <div className="mx-auto max-w-[1440px] rounded-[22px] border bg-surface p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Sau bán hàng</p>
            <h2 id="returns-title" className="mt-2 text-xl font-bold">Trả hàng từ đơn gốc</h2>
            <p className="mt-1 text-xs leading-5 text-muted">Hoàn tiền hoặc cấn trừ công nợ; đồ uống pha theo ly không nhập lại nguyên liệu.</p>
          </div>
          <label className="text-xs font-semibold">Đơn cần xử lý
            <select value={openOrderId} onChange={(event) => selectOrder(event.target.value)} className="ml-2 h-11 min-w-56 rounded-xl border bg-white px-3 text-sm">
              <option value="">Chọn đơn gần đây</option>
              {orders.map((item) => <option key={item.id} value={item.id}>{item.code} · {formatVnd(item.total)}</option>)}
            </select>
          </label>
        </div>

        {orders.length === 0 ? <p className="mt-5 rounded-xl bg-surface-soft p-4 text-sm text-muted">Chưa có đơn hoàn tất có thể trả.</p> : null}
        {order ? (
          <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="overflow-hidden rounded-xl border">
              {order.items.map((item) => {
                const remaining = item.soldQuantity - item.returnedQuantity;
                return (
                  <div key={item.id} className="grid gap-3 border-b p-4 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_110px_110px] sm:items-center">
                    <div>
                      <p className="text-sm font-bold">{item.name}</p>
                      <p className="mt-1 text-xs text-muted">Đã bán {item.soldQuantity} · Đã trả {item.returnedQuantity} · {formatVnd(item.unitPrice)}/ly</p>
                    </div>
                    <span className="text-xs font-semibold text-muted">Còn trả: {remaining}</span>
                    <input
                      aria-label={`Số lượng trả ${item.name}`}
                      type="number"
                      min="0"
                      max={remaining}
                      step="1"
                      disabled={remaining === 0}
                      value={quantities[item.id] ?? 0}
                      onChange={(event) => setQuantities((current) => ({
                        ...current,
                        [item.id]: Math.min(remaining, Math.max(0, Number(event.target.value))),
                      }))}
                      className="h-11 rounded-lg border px-3 text-right font-bold tabular-nums disabled:bg-surface-soft"
                    />
                  </div>
                );
              })}
            </div>
            <div>
              <label className="block text-xs font-semibold">Lý do trả hàng
                <textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={3} placeholder="Ví dụ: Pha sai món, khách yêu cầu hoàn..." className="mt-2 w-full rounded-xl border p-3 text-sm outline-none focus:border-primary" />
              </label>
              <p className="mt-3 text-xs text-muted">Hoàn qua: <strong className="text-foreground">{order.paymentMethod === "debt" ? "Cấn trừ công nợ" : order.paymentMethod === "cash" ? "Tiền mặt" : "Tài khoản ngân hàng"}</strong></p>
              {message ? <p role="status" className="mt-3 rounded-xl bg-primary/10 p-3 text-xs font-semibold leading-5 text-primary">{message}</p> : null}
              <button onClick={submitReturn} disabled={pending} className="mt-4 min-h-11 w-full cursor-pointer rounded-xl bg-primary px-4 text-sm font-bold text-white disabled:cursor-wait disabled:opacity-45">
                {pending ? "Đang hoàn trả..." : "Xác nhận trả & hoàn tiền"}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
