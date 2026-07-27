"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { createPurchaseOrder, receivePurchaseOrder } from "@/features/purchasing/actions";
import { formatVnd } from "@/lib/format";

type Order = {
  id: string;
  code: string;
  supplier: string;
  date: string;
  expected: string;
  lines: number;
  total: number;
  status: string;
};
type Supplier = { id: string; code: string; name: string };
type Material = { id: string; sku: string; name: string; cost: number };
type OrderLine = { id: number; materialId: string; quantity: number; unitPrice: number };

export function PurchasingScreen({
  initialOrders,
  suppliers,
  materials,
}: {
  initialOrders: Order[];
  suppliers: Supplier[];
  materials: Material[];
}) {
  const router = useRouter();
  const createDialog = useRef<HTMLDialogElement>(null);
  const orders = initialOrders;
  const [filter, setFilter] = useState("Tất cả");
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id ?? "");
  const [expected, setExpected] = useState("2026-07-29");
  const [lines, setLines] = useState<OrderLine[]>([
    { id: 1, materialId: materials[0]?.id ?? "", quantity: 20, unitPrice: materials[0]?.cost ?? 0 },
  ]);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  const total = lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
  const visibleOrders = filter === "Tất cả" ? orders : orders.filter((order) => order.status === filter);

  function addLine() {
    const first = materials[0];
    if (!first) return;
    setLines((current) => [...current, { id: Date.now(), materialId: first.id, quantity: 1, unitPrice: first.cost }]);
  }

  function updateLine(id: number, patch: Partial<OrderLine>) {
    setLines((current) => current.map((line) => line.id === id ? { ...line, ...patch } : line));
  }

  async function saveOrder() {
    if (!supplierId || lines.length === 0 || lines.some((line) => line.quantity <= 0 || line.unitPrice < 0)) {
      setMessage("Hãy kiểm tra nhà cung cấp, số lượng và đơn giá.");
      return;
    }
    setPending(true);
    const result = await createPurchaseOrder({
      supplierId,
      expectedDate: expected,
      lines: lines.map((line) => ({
        materialId: line.materialId,
        quantity: line.quantity,
        unitPrice: line.unitPrice,
      })),
    });
    setPending(false);
    setMessage(result.message);
    if (result.ok) {
      createDialog.current?.close();
      router.refresh();
    }
  }

  async function receiveOrder(order: Order) {
    if (!window.confirm(`Xác nhận nhận toàn bộ hàng đạt của ${order.code} và ghi công nợ nhà cung cấp?`)) return;
    setPending(true);
    const result = await receivePurchaseOrder(order.id);
    setPending(false);
    setMessage(result.message);
    if (result.ok) {
      router.refresh();
    }
  }

  const summary = useMemo(() => [
    ["Nháp", orders.filter((item) => item.status === "Nháp").length, orders.filter((item) => item.status === "Nháp").reduce((sum, item) => sum + item.total, 0)],
    ["Đã đặt", orders.filter((item) => item.status === "Đã đặt").length, orders.filter((item) => item.status === "Đã đặt").reduce((sum, item) => sum + item.total, 0)],
    ["Đã nhận", orders.filter((item) => item.status === "Đã nhận").length, orders.filter((item) => item.status === "Đã nhận").reduce((sum, item) => sum + item.total, 0)],
  ], [orders]);

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">03 · Cung ứng</p><h1 className="mt-2 text-3xl font-bold">Mua & nhận hàng</h1><p className="mt-2 text-sm text-muted">Tạo đơn mua bơ, nguyên liệu phụ và vật tư đóng gói.</p></div>
        <button disabled={pending || suppliers.length === 0 || materials.length === 0} onClick={() => createDialog.current?.showModal()} className="min-h-12 cursor-pointer rounded-xl bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-strong disabled:cursor-not-allowed disabled:opacity-45">Tạo đơn mua</button>
      </div>

      {message && <p role="status" className="mt-5 rounded-xl bg-primary/10 p-3 text-xs font-semibold text-primary">{message}</p>}

      <section className="mt-7 grid gap-4 sm:grid-cols-3">
        {summary.map(([label, count, value]) => <article key={String(label)} className="rounded-[18px] border bg-surface p-5"><p className="text-xs font-semibold text-muted">{label}</p><div className="mt-4 flex items-end justify-between"><p className="text-2xl font-bold">{count} đơn</p><p className="text-xs font-bold text-primary">{formatVnd(Number(value))}</p></div></article>)}
      </section>

      <section className="mt-6 overflow-hidden rounded-[20px] border bg-surface">
        <div className="flex flex-col justify-between gap-3 border-b p-5 sm:flex-row sm:items-center sm:px-6"><div><h2 className="text-lg font-bold">Đơn mua gần đây</h2><p className="mt-1 text-xs text-muted">Theo dõi từ đặt hàng đến nhập kho.</p></div><label className="text-xs font-semibold">Trạng thái<select value={filter} onChange={(event) => setFilter(event.target.value)} className="ml-2 h-10 rounded-lg border bg-white px-3"><option>Tất cả</option><option>Nháp</option><option>Đã đặt</option><option>Đã nhận</option></select></label></div>
        <div className="hidden grid-cols-[0.8fr_1.2fr_0.7fr_0.5fr_0.8fr_0.65fr_auto] gap-4 border-b bg-surface-soft/70 px-6 py-3 text-xs font-bold text-muted lg:grid"><span>Mã đơn</span><span>Nhà cung cấp</span><span>Ngày đặt</span><span>Số dòng</span><span>Tổng tiền</span><span>Trạng thái</span><span>Thao tác</span></div>
        <div className="divide-y">{visibleOrders.map((order) => <article key={order.code} className="grid gap-3 px-5 py-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr_0.7fr_0.5fr_0.8fr_0.65fr_auto] lg:items-center"><p className="text-xs font-bold text-primary">{order.code}</p><p className="text-sm font-semibold">{order.supplier}</p><p className="text-sm text-muted">{order.date}</p><p className="text-sm font-semibold">{order.lines}</p><p className="text-sm font-bold">{formatVnd(order.total)}</p><span className={`w-fit rounded-full px-2.5 py-1 text-[10px] font-bold ${order.status === "Đã nhận" ? "bg-primary/10 text-primary" : "bg-warning/10 text-[#80500e]"}`}>{order.status}</span>{order.status === "Đã đặt" ? <button disabled={pending} onClick={() => receiveOrder(order)} className="min-h-10 cursor-pointer rounded-lg border px-3 text-xs font-bold text-primary hover:bg-primary/5 disabled:cursor-wait disabled:opacity-45">{pending ? "Đang xử lý..." : "Nhận hàng"}</button> : <span className="text-[10px] text-muted">{order.status === "Đã nhận" ? "Đã nhập kho" : "Chưa thể nhận"}</span>}</article>)}</div>
      </section>

      <dialog ref={createDialog} onClick={(event) => event.target === event.currentTarget && createDialog.current?.close()} className="m-auto max-h-[calc(100dvh-2rem)] w-[min(980px,calc(100%-2rem))] overflow-y-auto rounded-[24px] border bg-surface p-0 text-foreground shadow-2xl backdrop:bg-primary-strong/55">
        <section className="p-5 sm:p-7">
          <div className="flex items-start justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-[0.12em] text-accent">Đơn mua mới</p><h2 className="mt-1 text-xl font-bold">Mã tạo tự động</h2><p className="mt-1 text-xs text-muted">Thêm từng nguyên vật liệu hoặc vật tư cần mua.</p></div><button aria-label="Đóng" onClick={() => createDialog.current?.close()} className="grid size-11 cursor-pointer place-items-center rounded-xl border text-xl">×</button></div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2"><label className="text-xs font-semibold">Nhà cung cấp<select value={supplierId} onChange={(event) => setSupplierId(event.target.value)} className="mt-2 h-11 w-full rounded-xl border bg-white px-3">{suppliers.map((item) => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}</select></label><label className="text-xs font-semibold">Ngày dự kiến nhận<input type="date" value={expected} onChange={(event) => setExpected(event.target.value)} className="mt-2 h-11 w-full rounded-xl border px-3" /></label></div>
          <div className="mt-6 space-y-3">{lines.map((line, index) => <div key={line.id} className="grid gap-3 rounded-2xl border p-4 lg:grid-cols-[36px_minmax(0,1fr)_140px_160px_44px] lg:items-end"><span className="grid size-9 place-items-center rounded-lg bg-surface-soft text-xs font-bold">{index + 1}</span><label className="text-xs font-semibold">NVL / vật tư<select value={line.materialId} onChange={(event) => { const material = materials.find((item) => item.id === event.target.value); updateLine(line.id, { materialId: event.target.value, unitPrice: material?.cost ?? 0 }); }} className="mt-2 h-11 w-full rounded-xl border bg-white px-3">{materials.map((item) => <option key={item.id} value={item.id}>{item.sku} · {item.name}</option>)}</select></label><label className="text-xs font-semibold">Số lượng<input type="number" min="0.01" value={line.quantity} onChange={(event) => updateLine(line.id, { quantity: Number(event.target.value) })} className="mt-2 h-11 w-full rounded-xl border px-3" /></label><label className="text-xs font-semibold">Đơn giá<input type="number" min="0" value={line.unitPrice} onChange={(event) => updateLine(line.id, { unitPrice: Number(event.target.value) })} className="mt-2 h-11 w-full rounded-xl border px-3" /></label><button type="button" aria-label={`Xóa dòng ${index + 1}`} onClick={() => setLines((current) => current.filter((item) => item.id !== line.id))} className="grid size-11 cursor-pointer place-items-center rounded-xl border text-danger">×</button></div>)}</div>
          <button onClick={addLine} className="mt-3 min-h-11 cursor-pointer rounded-xl border px-4 text-xs font-bold text-primary">+ Thêm dòng hàng</button>
          <div className="mt-6 flex flex-col justify-between gap-4 border-t pt-5 sm:flex-row sm:items-center"><div><p className="text-xs text-muted">{lines.length} dòng hàng</p><p className="mt-1 text-2xl font-bold text-primary">{formatVnd(total)}</p></div><button disabled={pending} onClick={saveOrder} className="min-h-12 cursor-pointer rounded-xl bg-primary px-6 text-sm font-bold text-white disabled:cursor-wait disabled:opacity-45">{pending ? "Đang lưu..." : "Lưu đơn mua"}</button></div>
        </section>
      </dialog>
    </main>
  );
}
