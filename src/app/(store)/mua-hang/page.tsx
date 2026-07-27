import type { Metadata } from "next";
import { requireProfile } from "@/features/auth/session";
import { PurchasingScreen } from "@/features/purchasing/purchasing-screen";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Mua hàng" };

export default async function PurchasingPage() {
  await requireProfile();
  const admin = createAdminClient();
  const [{ data: suppliers }, { data: materials }, { data: orders }] = await Promise.all([
    admin.from("suppliers").select("id, code, name").eq("is_active", true).order("name"),
    admin.from("materials").select("id, sku, name, default_unit_cost").eq("is_active", true).order("name"),
    admin
      .from("purchase_orders")
      .select("id, code, status, order_date, expected_date, suppliers(name), purchase_order_items(id, qty, unit_cost)")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const screenOrders = (orders ?? []).map((order) => ({
    id: order.id,
    code: order.code,
    supplier: order.suppliers?.[0]?.name ?? "Không xác định",
    date: new Intl.DateTimeFormat("vi-VN").format(new Date(`${order.order_date}T00:00:00`)),
    expected: order.expected_date ? new Intl.DateTimeFormat("vi-VN").format(new Date(`${order.expected_date}T00:00:00`)) : "—",
    lines: order.purchase_order_items.length,
    total: order.purchase_order_items.reduce((sum, item) => sum + Number(item.qty) * item.unit_cost, 0),
    status: order.status === "received" ? "Đã nhận" : order.status === "ordered" ? "Đã đặt" : order.status === "cancelled" ? "Đã hủy" : "Nháp",
  }));

  return (
    <PurchasingScreen
      initialOrders={screenOrders}
      suppliers={(suppliers ?? []).map((item) => ({ id: item.id, code: item.code, name: item.name }))}
      materials={(materials ?? []).map((item) => ({
        id: item.id,
        sku: item.sku,
        name: item.name,
        cost: item.default_unit_cost,
      }))}
    />
  );
}
