import type { Metadata } from "next";
import { demoCupProducts } from "@/data/cup-demo";

export const metadata: Metadata = { title: "Chuẩn bị & định mức" };

const prepOrders = [
  { code: "SX-260727-04", product: "Sinh tố bơ truyền thống", quantity: 20, time: "14:00", status: "Sẵn sàng", material: "Đủ NVL" },
  { code: "SX-260727-03", product: "Bơ dầm sầu riêng", quantity: 12, time: "13:00", status: "Đang chuẩn bị", material: "Đủ NVL" },
  { code: "SX-260727-02", product: "Sinh tố bơ protein", quantity: 15, time: "11:30", status: "Bị chặn", material: "Thiếu whey 180 g" },
  { code: "SX-260727-01", product: "Sinh tố bơ sữa dừa", quantity: 25, time: "09:00", status: "Hoàn thành", material: "Đã xuất NVL" },
];

export default function ProductionPage() {
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">04 · Chuẩn bị theo BOM</p><h1 className="mt-2 text-3xl font-bold">Lệnh chuẩn bị</h1><p className="mt-2 text-sm text-muted">Dùng cho đơn sỉ hoặc chuẩn bị trước; bán lẻ vẫn trừ BOM theo từng ly.</p></div><button className="min-h-12 rounded-xl bg-primary px-5 text-sm font-bold text-white">Tạo lệnh chuẩn bị</button></div>
      <section className="mt-7 grid gap-4 sm:grid-cols-4">{[["Chờ thực hiện", "1"], ["Đang làm", "1"], ["Bị chặn", "1"], ["Hoàn thành hôm nay", "3"]].map(([label, value]) => <article key={label} className="rounded-[18px] border bg-surface p-5"><p className="text-xs font-semibold text-muted">{label}</p><p className="mt-4 text-3xl font-bold tabular-nums">{value}</p></article>)}</section>
      <section className="mt-6 overflow-hidden rounded-[20px] border bg-surface"><div className="hidden grid-cols-[0.85fr_1.3fr_0.55fr_0.55fr_0.85fr_0.7fr] gap-4 border-b bg-surface-soft/70 px-6 py-3 text-xs font-bold text-muted lg:grid"><span>Mã lệnh</span><span>Sản phẩm</span><span>Số ly</span><span>Giờ</span><span>NVL</span><span>Trạng thái</span></div><div className="divide-y">{prepOrders.map((order) => <article key={order.code} className="grid gap-3 px-5 py-4 sm:px-6 lg:grid-cols-[0.85fr_1.3fr_0.55fr_0.55fr_0.85fr_0.7fr] lg:items-center"><p className="text-xs font-bold text-primary">{order.code}</p><p className="text-sm font-bold">{order.product}</p><p className="text-sm font-bold tabular-nums">{order.quantity} ly</p><p className="text-sm tabular-nums">{order.time}</p><p className={`text-xs font-semibold ${order.material.startsWith("Thiếu") ? "text-danger" : "text-primary"}`}>{order.material}</p><span className={`w-fit rounded-full px-2.5 py-1 text-[10px] font-bold ${order.status === "Hoàn thành" ? "bg-primary/10 text-primary" : order.status === "Bị chặn" ? "bg-danger/10 text-danger" : "bg-warning/10 text-[#80500e]"}`}>{order.status}</span></article>)}</div></section>
      <section className="mt-6 rounded-[20px] border bg-surface p-5 sm:p-6"><h2 className="text-lg font-bold">Nhu cầu cho 10 sản phẩm</h2><p className="mt-1 text-xs text-muted">Tổng hợp từ BOM đang hiệu lực</p><div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{demoCupProducts.slice(0, 5).map((product) => <article key={product.sku} className="rounded-xl bg-surface-soft p-4"><p className="text-xs font-bold">{product.name}</p><p className="mt-2 text-[10px] text-muted">{product.lines.length} thành phần · BOM {product.bomVersion}</p></article>)}</div></section>
    </main>
  );
}
