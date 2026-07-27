"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { calculateDemoBomCost, demoCupProducts, demoMaterials } from "@/data/cup-demo";
import { checkoutPos } from "@/features/pos/actions";
import { formatVnd } from "@/lib/format";

type CartLine = {
  sku: string;
  quantity: number;
};

const payments = [
  { value: "cash", label: "Tiền mặt" },
  { value: "transfer", label: "Chuyển khoản" },
  { value: "qr", label: "QR" },
  { value: "debt", label: "Ghi nợ" },
];

export function PosScreen({
  customers,
}: {
  customers: { id: string; name: string; phone: string | null }[];
}) {
  const router = useRouter();
  const [cart, setCart] = useState<CartLine[]>([
    { sku: "LY-BO-01", quantity: 2 },
    { sku: "LY-BO-05", quantity: 1 },
  ]);
  const [payment, setPayment] = useState("cash");
  const [discount, setDiscount] = useState(0);
  const [message, setMessage] = useState("");
  const [bankReceiptChecked, setBankReceiptChecked] = useState(false);
  const [customerId, setCustomerId] = useState(customers[0]?.id ?? "");
  const [pending, setPending] = useState(false);

  const cartDetails = useMemo(
    () =>
      cart.flatMap((line) => {
        const product = demoCupProducts.find((item) => item.sku === line.sku);
        return product ? [{ ...line, product, unitCost: calculateDemoBomCost(product) }] : [];
      }),
    [cart],
  );

  const subtotal = cartDetails.reduce((sum, line) => sum + line.product.price * line.quantity, 0);
  const cogs = cartDetails.reduce((sum, line) => sum + line.unitCost * line.quantity, 0);
  const total = Math.max(0, subtotal - discount);
  const totalCups = cart.reduce((sum, line) => sum + line.quantity, 0);

  const shortages = useMemo(() => {
    const required = new Map<string, number>();
    cartDetails.forEach((line) => {
      line.product.lines.forEach((component) => {
        required.set(
          component.materialSku,
          (required.get(component.materialSku) ?? 0) + component.quantity * line.quantity,
        );
      });
    });

    return [...required.entries()].flatMap(([sku, quantity]) => {
      const material = demoMaterials.find((item) => item.sku === sku);
      return material && material.stock < quantity
        ? [`${material.name}: cần ${quantity.toLocaleString("vi-VN")}, còn ${material.stock.toLocaleString("vi-VN")} ${material.unit}`]
        : [];
    });
  }, [cartDetails]);

  function addProduct(sku: string) {
    setMessage("");
    setCart((current) => {
      const existing = current.find((line) => line.sku === sku);
      return existing
        ? current.map((line) => (line.sku === sku ? { ...line, quantity: line.quantity + 1 } : line))
        : [...current, { sku, quantity: 1 }];
    });
  }

  function changeQuantity(sku: string, delta: number) {
    setCart((current) =>
      current
        .map((line) => (line.sku === sku ? { ...line, quantity: line.quantity + delta } : line))
        .filter((line) => line.quantity > 0),
    );
  }

  async function completeOrder() {
    if (cart.length === 0) {
      setMessage("Hãy thêm ít nhất một sản phẩm.");
      return;
    }
    if (shortages.length > 0) {
      setMessage("Không đủ nguyên liệu hoặc vật tư để hoàn tất đơn.");
      return;
    }
    if ((payment === "transfer" || payment === "qr") && !bankReceiptChecked) {
      setMessage("Chưa thể trừ nguyên vật liệu: cần xác nhận tiền đã vào tài khoản hoặc nhận webhook từ cổng thanh toán.");
      return;
    }
    if (payment === "debt" && !customerId) {
      setMessage("Bán công nợ bắt buộc chọn khách hàng.");
      return;
    }
    setPending(true);
    const result = await checkoutPos({
      customerId: payment === "debt" ? customerId : null,
      paymentMethod: payment,
      paymentConfirmed: payment === "cash" || payment === "debt" || bankReceiptChecked,
      discount,
      lines: cart,
    });
    setPending(false);
    setMessage(result.message);
    if (result.ok) {
      setCart([]);
      setDiscount(0);
      setBankReceiptChecked(false);
      router.refresh();
    }
  }

  return (
    <main className="grid min-h-[calc(100dvh-4rem)] lg:grid-cols-[minmax(0,1fr)_390px]">
      <section className="min-w-0 border-r p-4 sm:p-6 lg:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">02 · POS theo ly</p>
            <h1 className="mt-2 text-3xl font-bold tracking-[-0.035em]">Bán hàng</h1>
            <p className="mt-2 text-sm text-muted">Chọn món; BOM và lô nguyên liệu được hệ thống xử lý.</p>
          </div>
          <div className="rounded-xl border bg-surface px-4 py-3 text-xs font-semibold">
            Ca sáng · <span className="text-primary">Đang mở</span>
          </div>
        </div>

        <div className="mt-6 flex gap-3">
          <label className="sr-only" htmlFor="pos-search">Tìm món</label>
          <input id="pos-search" type="search" placeholder="Tìm món hoặc mã sản phẩm..." className="h-12 min-w-0 flex-1 rounded-xl border bg-surface px-4 text-base outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" />
          <button className="min-h-12 shrink-0 cursor-pointer rounded-xl border bg-surface px-4 text-xs font-bold text-primary hover:bg-surface-soft">Tất cả món</button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {demoCupProducts.map((product) => {
            const cost = calculateDemoBomCost(product);
            const inCart = cart.find((line) => line.sku === product.sku)?.quantity ?? 0;
            return (
              <button
                key={product.sku}
                onClick={() => addProduct(product.sku)}
                className="relative min-h-40 cursor-pointer rounded-[18px] border bg-surface p-4 text-left transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_12px_28px_rgba(32,54,41,0.08)] active:translate-y-0"
              >
                {inCart > 0 && <span className="absolute right-3 top-3 grid size-7 place-items-center rounded-full bg-primary text-[11px] font-bold text-white">{inCart}</span>}
                <span className="text-[10px] font-bold text-muted">{product.sku} · {product.size}</span>
                <h2 className="mt-3 pr-7 text-sm font-bold leading-5">{product.name}</h2>
                <div className="mt-5 flex items-end justify-between gap-2">
                  <p className="text-base font-bold text-primary tabular-nums">{formatVnd(product.price)}</p>
                  <p className="text-[9px] font-semibold text-muted">Vốn {formatVnd(cost)}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <aside className="flex min-h-[560px] flex-col bg-surface lg:sticky lg:top-16 lg:h-[calc(100dvh-4rem)]">
        <div className="border-b p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-accent">Đơn hiện tại</p>
              <h2 className="mt-1 text-xl font-bold">{totalCups} ly</h2>
            </div>
            <button onClick={() => setCart([])} className="min-h-10 cursor-pointer rounded-lg px-3 text-xs font-semibold text-danger hover:bg-danger/10">Xóa giỏ</button>
          </div>
        </div>

        <div className="flex-1 divide-y overflow-y-auto">
          {cartDetails.length === 0 ? (
            <div className="grid min-h-48 place-items-center p-6 text-center">
              <div>
                <p className="text-sm font-bold">Chưa có món trong đơn</p>
                <p className="mt-2 text-xs leading-5 text-muted">Chọn một món ở danh sách để bắt đầu.</p>
              </div>
            </div>
          ) : (
            cartDetails.map((line) => (
              <div key={line.sku} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold">{line.product.name}</p>
                    <p className="mt-1 text-[10px] text-muted">BOM {line.product.bomVersion} · {line.product.lines.length} thành phần</p>
                  </div>
                  <p className="text-sm font-bold tabular-nums">{formatVnd(line.product.price * line.quantity)}</p>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <div className="flex items-center rounded-xl border">
                    <button onClick={() => changeQuantity(line.sku, -1)} aria-label={`Giảm ${line.product.name}`} className="grid size-11 cursor-pointer place-items-center text-lg font-bold text-muted hover:bg-surface-soft">−</button>
                    <span className="w-10 text-center text-sm font-bold tabular-nums">{line.quantity}</span>
                    <button onClick={() => changeQuantity(line.sku, 1)} aria-label={`Tăng ${line.product.name}`} className="grid size-11 cursor-pointer place-items-center text-lg font-bold text-primary hover:bg-surface-soft">+</button>
                  </div>
                  <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[9px] font-bold text-primary">Đủ NVL</span>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="border-t p-4">
          <div className="grid grid-cols-4 gap-2">
            {payments.map((item) => (
              <button key={item.value} onClick={() => { setPayment(item.value); setMessage(""); setBankReceiptChecked(false); }} className={`min-h-11 cursor-pointer rounded-xl border px-2 text-[10px] font-bold ${payment === item.value ? "border-primary bg-primary text-white" : "bg-white text-muted hover:bg-surface-soft"}`}>
                {item.label}
              </button>
            ))}
          </div>

          {(payment === "transfer" || payment === "qr") && (
            <section aria-labelledby="bank-payment-title" className="mt-4 rounded-2xl border border-primary/20 bg-primary/5 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 id="bank-payment-title" className="text-xs font-bold">Thanh toán qua ngân hàng</h3>
                  <p className="mt-1 text-[10px] leading-4 text-muted">QR động sẽ hiện đúng số tiền và nội dung đơn sau khi quản trị gắn tài khoản nhận tiền.</p>
                </div>
                <span className="shrink-0 rounded-full bg-warning/15 px-2 py-1 text-[9px] font-bold text-warning">Chưa cấu hình</span>
              </div>
              <a href="/quan-tri#tai-khoan-ngan-hang" className="mt-3 flex min-h-11 items-center justify-center rounded-xl border bg-white px-3 text-xs font-bold text-primary hover:bg-surface-soft">
                Thêm tài khoản ngân hàng
              </a>
              <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border bg-white px-3 text-[10px] font-semibold leading-4">
                <input type="checkbox" checked={bankReceiptChecked} onChange={(event) => setBankReceiptChecked(event.target.checked)} className="size-4 accent-primary" />
                Tôi đã kiểm tra và xác nhận tiền đã vào tài khoản
              </label>
            </section>
          )}

          {payment === "debt" && (
            <label className="mt-4 block text-xs font-semibold">Khách hàng công nợ
              <select value={customerId} onChange={(event) => setCustomerId(event.target.value)} className="mt-2 h-11 w-full rounded-xl border bg-white px-3 text-sm outline-none focus:border-primary">
                {customers.length === 0 ? <option value="">Chưa có khách hàng</option> : null}
                {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}{customer.phone ? ` · ${customer.phone}` : ""}</option>)}
              </select>
            </label>
          )}

          <label htmlFor="discount" className="mt-4 flex items-center justify-between text-xs font-semibold">
            <span>Giảm giá đơn</span>
            <input id="discount" type="number" min="0" step="1000" value={discount} onChange={(event) => setDiscount(Math.max(0, Number(event.target.value)))} className="h-10 w-32 rounded-lg border px-3 text-right text-sm font-bold tabular-nums outline-none focus:border-primary" />
          </label>

          <dl className="mt-4 space-y-2 border-t pt-4 text-xs">
            <div className="flex justify-between"><dt className="text-muted">Tạm tính</dt><dd className="font-semibold tabular-nums">{formatVnd(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Giá vốn BOM</dt><dd className="font-semibold tabular-nums">{formatVnd(cogs)}</dd></div>
            <div className="flex items-end justify-between pt-2"><dt className="font-bold">Khách cần trả</dt><dd className="text-2xl font-bold text-primary tabular-nums">{formatVnd(total)}</dd></div>
          </dl>

          {message && <p role="status" className="mt-3 rounded-xl bg-primary/10 px-3 py-2 text-xs font-semibold leading-5 text-primary">{message}</p>}
          <button onClick={completeOrder} disabled={cart.length === 0 || pending} className="mt-4 min-h-13 w-full cursor-pointer rounded-xl bg-accent px-5 text-sm font-bold text-primary-strong hover:bg-[#a4c94b] disabled:cursor-not-allowed disabled:opacity-40">
            {pending ? "Đang thanh toán & khóa tồn..." : "Thanh toán & trừ nguyên vật liệu"}
          </button>
          <p className="mt-2 text-center text-[9px] font-medium text-muted">Chỉ trừ BOM sau khi phương thức thanh toán được xác nhận</p>
        </div>
      </aside>
    </main>
  );
}
