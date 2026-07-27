import type { Metadata } from "next";
import Link from "next/link";
import { demoCupProducts } from "@/data/cup-demo";
import { formatVnd } from "@/lib/format";

export const metadata: Metadata = { title: "Tổng quan" };

const alerts = [
  { name: "Bơ sáp chín", detail: "Lô BO-260727 · còn 1 ngày", tone: "Dùng trước" },
  { name: "Băng keo đóng ly", detail: "Tồn dưới mức tối thiểu", tone: "Tồn thấp" },
  { name: "Sữa tươi không đường", detail: "Lô SUA-260725 · còn 2 ngày", tone: "Dùng trước" },
];

const productPerformance = demoCupProducts.map((product, index) => {
  const quantities = [418, 356, 331, 304, 286, 271, 249, 228, 205, 184];
  const quantity = quantities[index] ?? Math.max(80, 180 - index * 12);
  return { sku: product.sku, name: product.name, quantity, revenue: quantity * product.price };
});

const periodConfig = {
  day: { label: "Hôm nay", multiplier: 1, revenue: 12_480_000, orders: 28, cups: 242 },
  "7d": { label: "7 ngày", multiplier: 7, revenue: 82_650_000, orders: 186, cups: 1_584 },
  "30d": { label: "30 ngày", multiplier: 24, revenue: 286_400_000, orders: 648, cups: 5_472 },
} as const;

type Period = keyof typeof periodConfig;

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const params = await searchParams;
  const period: Period = params.period === "day" || params.period === "30d" ? params.period : "7d";
  const current = periodConfig[period];
  const chartSeries = {
    day: {
      labels: ["08h", "10h", "12h", "14h", "16h", "18h", "20h"],
      values: [820_000, 1_260_000, 2_140_000, 1_480_000, 1_720_000, 2_860_000, 2_200_000],
    },
    "7d": {
      labels: ["T2", "T3", "T4", "T5", "T6", "T7", "CN"],
      values: [9_200_000, 10_800_000, 11_400_000, 10_150_000, 12_600_000, 15_300_000, 13_200_000],
    },
    "30d": {
      labels: ["01", "04", "07", "10", "13", "16", "19", "22", "25", "28"],
      values: [23_600_000, 26_800_000, 25_200_000, 29_400_000, 27_900_000, 30_800_000, 31_600_000, 28_700_000, 33_400_000, 29_000_000],
    },
  }[period];
  const chartMaximum = Math.max(...chartSeries.values);
  const grossProfit = Math.round(current.revenue * 0.384);
  const averageOrder = Math.round(current.revenue / current.orders);
  const metrics = [
    { label: "Doanh thu thuần", value: formatVnd(current.revenue), note: current.label, change: 12.8, comparison: "Tăng so với cùng kỳ", favorable: true },
    { label: "Đơn hoàn tất", value: current.orders.toLocaleString("vi-VN"), note: `${(current.orders / Math.max(1, current.multiplier)).toFixed(1)} đơn/ngày`, change: 9.6, comparison: "Tăng so với cùng kỳ", favorable: true },
    { label: "Số ly bán", value: `${current.cups.toLocaleString("vi-VN")} ly`, note: `${(current.cups / current.orders).toFixed(1)} ly/đơn`, change: 11.2, comparison: "Tăng so với cùng kỳ", favorable: true },
    { label: "Lợi nhuận gộp", value: formatVnd(grossProfit), note: "Biên gộp 38,4%", change: 8.4, comparison: "Tăng so với cùng kỳ", favorable: true },
    { label: "Giá trị đơn TB", value: formatVnd(averageOrder), note: "Trên đơn đã thanh toán", change: 2.9, comparison: "Tăng so với cùng kỳ", favorable: true },
    { label: "Cần xử lý", value: `${alerts.length} cảnh báo`, note: "1 tồn thấp · 2 sắp hết hạn", change: -25, comparison: "Ít hơn cùng kỳ", favorable: true },
  ];
  const scaledPerformance = productPerformance.map((item) => ({
    ...item,
    quantity: Math.round(item.quantity * current.multiplier),
    revenue: Math.round(item.revenue * current.multiplier),
  }));
  const topByRevenue = [...scaledPerformance].sort((a, b) => b.revenue - a.revenue).slice(0, 15);
  const topByQuantity = [...scaledPerformance].sort((a, b) => b.quantity - a.quantity).slice(0, 15);
  const csv = [
    "SKU,Sản phẩm,Số lượng,Doanh thu",
    ...topByRevenue.map((item) => `${item.sku},"${item.name}",${item.quantity},${item.revenue}`),
  ].join("\n");
  const csvHref = `data:text/csv;charset=utf-8,%EF%BB%BF${encodeURIComponent(csv)}`;

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Thứ Hai, 27/07/2026</p>
          <h1 className="mt-2 text-3xl font-bold tracking-[-0.035em] sm:text-4xl">Tổng quan kinh doanh</h1>
          <p className="mt-2 text-sm text-muted">Điều hành và phân tích cửa hàng trên cùng một màn hình.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/ban-hang" className="flex min-h-12 items-center justify-center rounded-xl bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-strong">Mở bán hàng</Link>
          <a href={csvHref} download={`bao-cao-san-pham-${period}.csv`} className="flex min-h-12 items-center justify-center rounded-xl border bg-white px-5 text-sm font-semibold text-primary hover:bg-surface-soft">Xuất CSV</a>
        </div>
      </div>

      <nav aria-label="Chọn kỳ phân tích" className="mt-7 flex w-fit gap-1 rounded-xl border bg-surface p-1">
        {(Object.entries(periodConfig) as [Period, (typeof periodConfig)[Period]][]).map(([key, config]) => (
          <Link key={key} href={`/tong-quan?period=${key}`} className={`flex min-h-10 items-center rounded-lg px-4 text-xs font-bold ${period === key ? "bg-primary text-white" : "text-muted hover:bg-surface-soft"}`}>{config.label}</Link>
        ))}
      </nav>

      <section className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label={`Chỉ số ${current.label.toLowerCase()}`}>
        {metrics.map((metric, index) => (
          <article key={metric.label} className="rounded-[20px] border bg-surface p-5 shadow-[0_10px_30px_rgba(32,54,41,0.05)]">
            <div className="flex items-start justify-between">
              <p className="text-sm font-semibold text-muted">{metric.label}</p>
              <span className="text-[10px] font-bold text-[#9aa69d] tabular-nums">{String(index + 1).padStart(2, "0")}</span>
            </div>
            <p className="mt-5 text-2xl font-bold tracking-[-0.035em] tabular-nums">{metric.value}</p>
            <p className="mt-2 text-xs font-medium text-muted">{metric.note}</p>
            <div className="mt-4 border-t pt-3">
              <p className={`flex items-center gap-1.5 text-xs font-bold ${metric.favorable ? "text-primary" : "text-danger"}`}>
                <span aria-hidden="true">{metric.change >= 0 ? "↑" : "↓"}</span>
                <span>{Math.abs(metric.change).toLocaleString("vi-VN")}%</span>
                <span className="font-medium text-muted">so với cùng kỳ</span>
              </p>
              <p className="mt-1 text-[10px] font-medium text-muted">{metric.comparison}</p>
            </div>
          </article>
        ))}
      </section>

      <section className="mt-6">
        <article className="min-h-80 rounded-[22px] border bg-surface p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold">Xu hướng doanh thu</h2>
              <p className="mt-1 text-xs text-muted">Kỳ phân tích: {current.label}</p>
            </div>
            <span className="rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">+12,8%</span>
          </div>
          <div className="mt-8 flex h-48 items-end gap-3 border-b border-l pl-3 sm:gap-5">
            {chartSeries.values.map((value, index) => (
              <div key={index} className="flex h-full flex-1 items-end">
                <div
                  className={`w-full rounded-t-md ${index === 5 ? "bg-accent" : "bg-primary/80"}`}
                  style={{ height: `${Math.max(18, Math.round((value / chartMaximum) * 100))}%` }}
                  title={formatVnd(value)}
                />
              </div>
            ))}
          </div>
          <div className="mt-3 grid gap-3 text-center text-[10px] font-semibold text-muted sm:gap-5" style={{ gridTemplateColumns: `repeat(${chartSeries.labels.length}, minmax(0, 1fr))` }}>
            {chartSeries.labels.map((label) => <span key={label}>{label}</span>)}
          </div>
        </article>
      </section>

      <section className="mt-6 grid items-start gap-6 lg:grid-cols-2" aria-label="Top sản phẩm bán ra">
        <ProductRanking
          title="Top 15 theo số lượng"
          description={`Xếp hạng theo số ly đã thanh toán · đang hiển thị ${topByQuantity.length} sản phẩm có dữ liệu`}
          items={topByQuantity.map((item) => ({ ...item, value: item.quantity, formatted: `${item.quantity.toLocaleString("vi-VN")} ly` }))}
          barClass="bg-accent"
        />
        <ProductRanking
          title="Top 15 theo doanh thu"
          description={`Xếp hạng theo doanh thu thuần · đang hiển thị ${topByRevenue.length} sản phẩm có dữ liệu`}
          items={topByRevenue.map((item) => ({ ...item, value: item.revenue, formatted: formatVnd(item.revenue) }))}
          barClass="bg-primary"
        />
      </section>

      <section className="mt-6 rounded-[22px] border bg-surface p-5 sm:p-6" aria-labelledby="dashboard-alerts-title">
        <div className="flex items-center justify-between">
          <div>
            <h2 id="dashboard-alerts-title" className="text-lg font-bold">Cần xử lý</h2>
            <p className="mt-1 text-xs text-muted">Ưu tiên theo hạn dùng và tồn kho</p>
          </div>
          <span className="grid size-9 place-items-center rounded-full bg-warning/10 text-xs font-bold text-[#80500e]">{alerts.length}</span>
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {alerts.map((alert) => (
            <article key={alert.name} className="rounded-2xl border bg-surface-soft/50 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold">{alert.name}</h3>
                  <p className="mt-1 text-xs leading-5 text-muted">{alert.detail}</p>
                </div>
                <span className="shrink-0 rounded-full bg-warning/10 px-2.5 py-1 text-[10px] font-bold text-[#80500e]">
                  {alert.tone}
                </span>
              </div>
            </article>
          ))}
        </div>
        <Link href="/ton-kho" className="mt-4 flex min-h-11 items-center justify-center rounded-xl border text-xs font-semibold text-primary hover:bg-surface-soft">
          Xem toàn bộ cảnh báo
        </Link>
      </section>
    </main>
  );
}

type RankingItem = {
  sku: string;
  name: string;
  value: number;
  formatted: string;
};

function ProductRanking({
  title,
  description,
  items,
  barClass,
}: {
  title: string;
  description: string;
  items: RankingItem[];
  barClass: string;
}) {
  const maximum = Math.max(...items.map((item) => item.value), 1);

  return (
    <article className="rounded-[22px] border bg-surface p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
        <div>
          <h2 className="text-lg font-bold">{title}</h2>
          <p className="mt-1 text-xs leading-5 text-muted">{description}</p>
        </div>
        <span className="w-fit rounded-full bg-surface-soft px-3 py-1.5 text-[10px] font-bold text-muted">Theo kỳ đã chọn</span>
      </div>
      <ol className="mt-6 space-y-3">
        {items.map((item, index) => (
          <li key={item.sku} className="grid grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-3">
            <span className={`grid size-6 place-items-center rounded-md text-[9px] font-bold ${index < 3 ? "bg-primary text-white" : "bg-surface-soft text-muted"}`}>{index + 1}</span>
            <div className="min-w-0">
              <div className="flex justify-between gap-3">
                <p className="truncate text-xs font-semibold" title={item.name}>{item.name}</p>
                <span className="shrink-0 text-[9px] font-medium text-muted">{item.sku}</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-soft">
                <div className={`h-full rounded-full ${barClass}`} style={{ width: `${Math.max(4, (item.value / maximum) * 100)}%` }} />
              </div>
            </div>
            <span className="min-w-20 text-right text-xs font-bold tabular-nums">{item.formatted}</span>
          </li>
        ))}
      </ol>
    </article>
  );
}
