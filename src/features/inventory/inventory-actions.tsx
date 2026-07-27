"use client";

import { FormEvent, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { closeQuickStocktake, recordMaterialWastage } from "@/features/inventory/actions";

type ActionMessage = {
  tone: "success" | "error";
  text: string;
} | null;

type InventoryBatch = {
  id: string;
  code: string;
  material: string;
  remaining: number;
  unit: string;
};

const emptyBatch: InventoryBatch = {
  id: "",
  code: "—",
  material: "Không có lô tồn",
  remaining: 0,
  unit: "",
};

export function InventoryActions({ batches }: { batches: InventoryBatch[] }) {
  const router = useRouter();
  const wastageDialog = useRef<HTMLDialogElement>(null);
  const stocktakeDialog = useRef<HTMLDialogElement>(null);
  const [message, setMessage] = useState<ActionMessage>(null);
  const [wastageBatch, setWastageBatch] = useState(batches[0]?.id ?? "");
  const [stocktakeBatch, setStocktakeBatch] = useState(batches[0]?.id ?? "");
  const [pending, setPending] = useState(false);

  const selectedWastageBatch = useMemo(
    () => batches.find((batch) => batch.id === wastageBatch) ?? batches[0] ?? emptyBatch,
    [batches, wastageBatch],
  );
  const selectedStocktakeBatch = useMemo(
    () => batches.find((batch) => batch.id === stocktakeBatch) ?? batches[0] ?? emptyBatch,
    [batches, stocktakeBatch],
  );

  async function submitWastage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedWastageBatch.id) return;
    const form = new FormData(event.currentTarget);
    const quantity = Number(form.get("quantity"));

    if (!Number.isFinite(quantity) || quantity <= 0 || quantity > selectedWastageBatch.remaining) {
      setMessage({ tone: "error", text: `Số lượng hao hụt phải lớn hơn 0 và không vượt ${selectedWastageBatch.remaining.toLocaleString("vi-VN")} ${selectedWastageBatch.unit}.` });
      return;
    }

    setPending(true);
    const result = await recordMaterialWastage({
      requestId: crypto.randomUUID(),
      batchId: selectedWastageBatch.id,
      quantity,
      reason: String(form.get("reason")),
      note: String(form.get("note") ?? ""),
    });
    setPending(false);
    setMessage({ tone: result.ok ? "success" : "error", text: result.message });
    if (result.ok) {
      wastageDialog.current?.close();
      router.refresh();
    }
  }

  async function submitStocktake(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedStocktakeBatch.id) return;
    const form = new FormData(event.currentTarget);
    const counted = Number(form.get("counted"));

    if (!Number.isFinite(counted) || counted < 0) {
      setMessage({ tone: "error", text: "Số lượng kiểm kê thực tế phải từ 0 trở lên." });
      return;
    }

    setPending(true);
    const result = await closeQuickStocktake({
      batchId: selectedStocktakeBatch.id,
      countedQuantity: counted,
      note: `Người kiểm kê: ${String(form.get("counter") ?? "")}`,
    });
    setPending(false);
    setMessage({ tone: result.ok ? "success" : "error", text: result.message });
    if (result.ok) {
      stocktakeDialog.current?.close();
      router.refresh();
    }
  }

  return (
    <>
      <div className="flex flex-col items-stretch gap-2 sm:items-end">
        <div className="flex gap-2">
          <button disabled={pending || batches.length === 0} type="button" onClick={() => { setMessage(null); wastageDialog.current?.showModal(); }} className="min-h-11 cursor-pointer rounded-xl border bg-surface px-4 text-xs font-bold text-primary hover:bg-surface-soft disabled:cursor-not-allowed disabled:opacity-45">
            Ghi hao hụt
          </button>
          <button disabled={pending || batches.length === 0} type="button" onClick={() => { setMessage(null); stocktakeDialog.current?.showModal(); }} className="min-h-11 cursor-pointer rounded-xl bg-primary px-4 text-xs font-bold text-white hover:bg-primary-strong disabled:cursor-not-allowed disabled:opacity-45">
            Mở kiểm kê
          </button>
        </div>
        {message ? (
          <p role="status" aria-live="polite" className={`max-w-md text-xs font-semibold ${message.tone === "success" ? "text-primary" : "text-danger"}`}>
            {message.text}
          </p>
        ) : null}
      </div>

      <dialog ref={wastageDialog} aria-labelledby="wastage-title" onClick={(event) => event.target === event.currentTarget && wastageDialog.current?.close()} className="m-auto max-h-[calc(100dvh-2rem)] w-[min(680px,calc(100%-2rem))] overflow-y-auto rounded-[24px] border bg-surface p-0 text-foreground shadow-2xl backdrop:bg-primary-strong/55">
        <section className="p-5 sm:p-7">
          <DialogHeader eyebrow="Xuất kho có lý do" title="Ghi nhận hao hụt" titleId="wastage-title" onClose={() => wastageDialog.current?.close()} />
          <form onSubmit={submitWastage} className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-semibold sm:col-span-2">Lô nguyên liệu
              <select value={wastageBatch} onChange={(event) => setWastageBatch(event.target.value)} className="mt-2 h-11 w-full rounded-xl border bg-white px-3 text-sm outline-none focus:border-primary">
                {batches.map((batch) => <option key={batch.id} value={batch.id}>{batch.code} · {batch.material} · còn {batch.remaining.toLocaleString("vi-VN")} {batch.unit}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold">Số lượng hao hụt ({selectedWastageBatch.unit})
              <input name="quantity" required type="number" min="0.001" max={selectedWastageBatch.remaining} step="0.001" placeholder="0" className="mt-2 h-11 w-full rounded-xl border px-3 text-sm outline-none focus:border-primary" />
            </label>
            <label className="text-xs font-semibold">Lý do chuẩn
              <select name="reason" required className="mt-2 h-11 w-full rounded-xl border bg-white px-3 text-sm outline-none focus:border-primary">
                <option value="expired">Hết hạn / hư hỏng</option>
                <option value="quality">Không đạt chất lượng</option>
                <option value="preparation">Hao hụt sơ chế</option>
                <option value="breakage">Rơi vỡ / thất thoát</option>
              </select>
            </label>
            <label className="text-xs font-semibold sm:col-span-2">Ghi chú
              <textarea name="note" rows={3} placeholder="Mô tả ngắn để truy vết" className="mt-2 w-full rounded-xl border p-3 text-sm outline-none focus:border-primary" />
            </label>
            <p className="rounded-xl bg-warning/10 p-3 text-xs leading-5 text-[#76541f] sm:col-span-2">Thao tác này tạo movement <strong>wastage_out</strong> trên Supabase và không cho tồn lô âm.</p>
            {message?.tone === "error" ? <p role="alert" className="text-xs font-semibold text-danger sm:col-span-2">{message.text}</p> : null}
            <button disabled={pending} type="submit" className="min-h-11 cursor-pointer rounded-xl bg-primary px-5 text-xs font-bold text-white hover:bg-primary-strong disabled:cursor-wait disabled:opacity-45 sm:col-span-2">{pending ? "Đang ghi ledger..." : "Lưu phiếu hao hụt"}</button>
          </form>
        </section>
      </dialog>

      <dialog ref={stocktakeDialog} aria-labelledby="stocktake-title" onClick={(event) => event.target === event.currentTarget && stocktakeDialog.current?.close()} className="m-auto max-h-[calc(100dvh-2rem)] w-[min(680px,calc(100%-2rem))] overflow-y-auto rounded-[24px] border bg-surface p-0 text-foreground shadow-2xl backdrop:bg-primary-strong/55">
        <section className="p-5 sm:p-7">
          <DialogHeader eyebrow="Đối chiếu tồn thực tế" title="Mở phiên kiểm kê" titleId="stocktake-title" onClose={() => stocktakeDialog.current?.close()} />
          <form onSubmit={submitStocktake} className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-semibold sm:col-span-2">Lô kiểm kê
              <select value={stocktakeBatch} onChange={(event) => setStocktakeBatch(event.target.value)} className="mt-2 h-11 w-full rounded-xl border bg-white px-3 text-sm outline-none focus:border-primary">
                {batches.map((batch) => <option key={batch.id} value={batch.id}>{batch.code} · {batch.material}</option>)}
              </select>
            </label>
            <div className="rounded-xl bg-surface-soft p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted">Tồn hệ thống</p>
              <p className="mt-2 text-lg font-bold tabular-nums">{selectedStocktakeBatch.remaining.toLocaleString("vi-VN")} {selectedStocktakeBatch.unit}</p>
            </div>
            <label className="text-xs font-semibold">Tồn đếm thực tế ({selectedStocktakeBatch.unit})
              <input name="counted" required type="number" min="0" step="0.001" defaultValue={selectedStocktakeBatch.remaining} key={selectedStocktakeBatch.code} className="mt-2 h-11 w-full rounded-xl border px-3 text-sm font-bold outline-none focus:border-primary" />
            </label>
            <label className="text-xs font-semibold sm:col-span-2">Người kiểm kê
              <input name="counter" required defaultValue="Nhân viên kho" className="mt-2 h-11 w-full rounded-xl border px-3 text-sm outline-none focus:border-primary" />
            </label>
            <p className="rounded-xl bg-primary/5 p-3 text-xs leading-5 text-muted sm:col-span-2">Khi xác nhận, hệ thống đóng kiểm kê tháng cho toàn bộ lô đang còn tồn và chỉ tạo movement ở các lô có chênh lệch.</p>
            {message?.tone === "error" ? <p role="alert" className="text-xs font-semibold text-danger sm:col-span-2">{message.text}</p> : null}
            <button disabled={pending} type="submit" className="min-h-11 cursor-pointer rounded-xl bg-primary px-5 text-xs font-bold text-white hover:bg-primary-strong disabled:cursor-wait disabled:opacity-45 sm:col-span-2">{pending ? "Đang đóng kiểm kê..." : "Đóng kiểm kê tháng"}</button>
          </form>
        </section>
      </dialog>
    </>
  );
}

function DialogHeader({
  eyebrow,
  title,
  titleId,
  onClose,
}: {
  eyebrow: string;
  title: string;
  titleId: string;
  onClose: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-accent">{eyebrow}</p>
        <h2 id={titleId} className="mt-1 text-xl font-bold">{title}</h2>
      </div>
      <button type="button" aria-label={`Đóng ${title.toLowerCase()}`} onClick={onClose} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl border bg-white text-xl text-muted hover:bg-surface-soft">×</button>
    </div>
  );
}
