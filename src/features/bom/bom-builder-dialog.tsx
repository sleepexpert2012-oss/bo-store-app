"use client";

import { useMemo, useRef, useState } from "react";
import { demoCupProducts, demoMaterials } from "@/data/cup-demo";
import { formatVnd } from "@/lib/format";

type BomLine = { id: number; materialSku: string; quantity: number; wastage: number };

export function BomBuilderDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [productSku, setProductSku] = useState(demoCupProducts[0].sku);
  const [effectiveDate, setEffectiveDate] = useState("2026-07-28");
  const [status, setStatus] = useState<"Nháp" | "Kích hoạt">("Nháp");
  const [message, setMessage] = useState("");
  const [lines, setLines] = useState<BomLine[]>([
    { id: 1, materialSku: "NL-BO-SAP", quantity: 0.18, wastage: 4 },
    { id: 2, materialSku: "VT-LY-500", quantity: 1, wastage: 0 },
  ]);

  const product = demoCupProducts.find((item) => item.sku === productSku) ?? demoCupProducts[0];
  const cost = useMemo(() => lines.reduce((sum, line) => {
    const material = demoMaterials.find((item) => item.sku === line.materialSku);
    return sum + (material?.cost ?? 0) * line.quantity * (1 + line.wastage / 100);
  }, 0), [lines]);

  function updateLine(id: number, patch: Partial<BomLine>) {
    setLines((current) => current.map((line) => line.id === id ? { ...line, ...patch } : line));
    setMessage("");
  }

  function addLine() {
    const unused = demoMaterials.find((material) => !lines.some((line) => line.materialSku === material.sku)) ?? demoMaterials[0];
    setLines((current) => [...current, { id: Date.now(), materialSku: unused.sku, quantity: 1, wastage: 0 }]);
  }

  function saveBom() {
    const duplicates = new Set(lines.map((line) => line.materialSku)).size !== lines.length;
    if (lines.length === 0 || lines.some((line) => line.quantity <= 0 || line.wastage < 0 || line.wastage > 100) || duplicates) {
      setMessage("BOM cần ít nhất một dòng, không trùng vật tư, số lượng > 0 và hao hụt từ 0–100%.");
      return;
    }
    setMessage(`Đã lưu BOM v2 cho ${product.name} ở trạng thái ${status.toLowerCase()} trong phiên demo.`);
  }

  return (
    <>
      <button onClick={() => { setMessage(""); dialogRef.current?.showModal(); }} className="min-h-12 cursor-pointer rounded-xl bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-strong">
        Tạo công thức mới
      </button>
      <dialog ref={dialogRef} aria-labelledby="bom-builder-title" onClick={(event) => event.target === event.currentTarget && dialogRef.current?.close()} className="m-auto max-h-[calc(100dvh-2rem)] w-[min(1040px,calc(100%-2rem))] overflow-y-auto rounded-[24px] border bg-surface p-0 text-foreground shadow-2xl backdrop:bg-primary-strong/55">
        <section className="p-5 sm:p-7">
          <div className="flex items-start justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-[0.12em] text-accent">BOM theo 1 ly đầu ra</p><h2 id="bom-builder-title" className="mt-1 text-xl font-bold">Tạo công thức mới</h2><p className="mt-1 text-xs text-muted">Phiên bản mới không ghi đè BOM đang áp dụng.</p></div><button aria-label="Đóng trình tạo BOM" onClick={() => dialogRef.current?.close()} className="grid size-11 cursor-pointer place-items-center rounded-xl border text-xl">×</button></div>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <label className="text-xs font-semibold">Sản phẩm đầu ra<select value={productSku} onChange={(event) => setProductSku(event.target.value)} className="mt-2 h-11 w-full rounded-xl border bg-white px-3">{demoCupProducts.map((item) => <option key={item.sku} value={item.sku}>{item.sku} · {item.name}</option>)}</select></label>
            <label className="text-xs font-semibold">Ngày hiệu lực<input type="date" value={effectiveDate} onChange={(event) => setEffectiveDate(event.target.value)} className="mt-2 h-11 w-full rounded-xl border px-3" /></label>
            <label className="text-xs font-semibold">Trạng thái<select value={status} onChange={(event) => setStatus(event.target.value as "Nháp" | "Kích hoạt")} className="mt-2 h-11 w-full rounded-xl border bg-white px-3"><option>Nháp</option><option>Kích hoạt</option></select></label>
          </div>

          <div className="mt-6 overflow-hidden rounded-2xl border">
            <div className="hidden grid-cols-[36px_minmax(0,1fr)_130px_120px_150px_44px] gap-3 border-b bg-surface-soft px-4 py-3 text-[10px] font-bold text-muted lg:grid"><span>#</span><span>Nguyên liệu / vật tư</span><span>Định mức</span><span>Hao hụt</span><span>Chi phí</span><span /></div>
            <div className="divide-y">{lines.map((line, index) => {
              const material = demoMaterials.find((item) => item.sku === line.materialSku);
              const lineCost = (material?.cost ?? 0) * line.quantity * (1 + line.wastage / 100);
              return <div key={line.id} className="grid gap-3 p-4 lg:grid-cols-[36px_minmax(0,1fr)_130px_120px_150px_44px] lg:items-center"><span className="grid size-8 place-items-center rounded-lg bg-surface-soft text-xs font-bold">{index + 1}</span><label className="text-[10px] font-semibold lg:text-xs"><span className="lg:sr-only">Nguyên liệu</span><select value={line.materialSku} onChange={(event) => updateLine(line.id, { materialSku: event.target.value })} className="mt-1 h-11 w-full rounded-xl border bg-white px-3 lg:mt-0">{demoMaterials.map((item) => <option key={item.sku} value={item.sku}>{item.sku} · {item.name} ({item.unit})</option>)}</select></label><label className="text-[10px] font-semibold"><span className="lg:sr-only">Định mức</span><input type="number" min="0.0001" step="0.01" value={line.quantity} onChange={(event) => updateLine(line.id, { quantity: Number(event.target.value) })} className="mt-1 h-11 w-full rounded-xl border px-3 lg:mt-0" /></label><label className="text-[10px] font-semibold"><span className="lg:sr-only">Hao hụt %</span><input type="number" min="0" max="100" value={line.wastage} onChange={(event) => updateLine(line.id, { wastage: Number(event.target.value) })} className="mt-1 h-11 w-full rounded-xl border px-3 lg:mt-0" /></label><p className="text-sm font-bold tabular-nums">{formatVnd(lineCost)}</p><button aria-label={`Xóa thành phần ${index + 1}`} onClick={() => setLines((current) => current.filter((item) => item.id !== line.id))} className="grid size-11 cursor-pointer place-items-center rounded-xl border text-danger">×</button></div>;
            })}</div>
          </div>
          <button onClick={addLine} className="mt-3 min-h-11 cursor-pointer rounded-xl border px-4 text-xs font-bold text-primary">+ Thêm thành phần</button>

          {message && <p role="status" className={`mt-4 rounded-xl p-3 text-xs font-semibold ${message.startsWith("Đã lưu") ? "bg-primary/10 text-primary" : "bg-danger/10 text-danger"}`}>{message}</p>}
          <div className="mt-6 grid gap-4 border-t pt-5 sm:grid-cols-[1fr_auto_auto] sm:items-center"><div><p className="text-xs text-muted">Giá vốn BOM dự kiến</p><p className="mt-1 text-2xl font-bold text-primary">{formatVnd(cost)}</p><p className="mt-1 text-[10px] text-muted">Lãi gộp chuẩn: {formatVnd(product.price - cost)} / ly</p></div><button onClick={() => dialogRef.current?.close()} className="min-h-11 cursor-pointer rounded-xl border px-5 text-xs font-bold text-muted">Hủy</button><button onClick={saveBom} className="min-h-11 cursor-pointer rounded-xl bg-primary px-6 text-xs font-bold text-white">Lưu BOM v2</button></div>
        </section>
      </dialog>
    </>
  );
}
