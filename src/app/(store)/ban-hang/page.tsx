import type { Metadata } from "next";
import { requireProfile } from "@/features/auth/session";
import { PosScreen } from "@/features/pos/pos-screen";
import { SalesReturnPanel, type ReturnableOrder } from "@/features/pos/sales-return-panel";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "Bán hàng",
};

export default async function SalesPage() {
  await requireProfile();
  const admin = createAdminClient();
  const [{ data: customers }, { data: orders }] = await Promise.all([
    admin.from("customers").select("id, name, phone").eq("is_active", true).order("name"),
    admin.from("sales_orders")
      .select("id, code, total, payment_method, created_at")
      .in("status", ["completed", "returned"])
      .order("created_at", { ascending: false })
      .limit(12),
  ]);
  const orderIds = (orders ?? []).map((order) => order.id);
  const [{ data: items }, { data: returns }] = orderIds.length > 0
    ? await Promise.all([
        admin.from("sales_order_items").select("id, sales_order_id, product_id, qty, unit_price").in("sales_order_id", orderIds),
        admin.from("sales_returns").select("id, sales_order_id").in("sales_order_id", orderIds),
      ])
    : [{ data: [] }, { data: [] }];
  const itemIds = (items ?? []).map((item) => item.id);
  const productIds = [...new Set((items ?? []).map((item) => item.product_id))];
  const returnIds = (returns ?? []).map((item) => item.id);
  const [{ data: products }, { data: returnedItems }] = await Promise.all([
    productIds.length > 0
      ? admin.from("products").select("id, name").in("id", productIds)
      : Promise.resolve({ data: [] }),
    returnIds.length > 0 && itemIds.length > 0
      ? admin.from("sales_return_items").select("sales_return_id, sales_order_item_id, qty").in("sales_return_id", returnIds).in("sales_order_item_id", itemIds)
      : Promise.resolve({ data: [] }),
  ]);
  const productNames = new Map((products ?? []).map((product) => [product.id, product.name]));
  const returnedByItem = new Map<string, number>();
  (returnedItems ?? []).forEach((item) => {
    returnedByItem.set(item.sales_order_item_id, (returnedByItem.get(item.sales_order_item_id) ?? 0) + Number(item.qty));
  });
  const returnableOrders: ReturnableOrder[] = (orders ?? []).flatMap((order) => {
    const orderItems = (items ?? []).filter((item) => item.sales_order_id === order.id).map((item) => ({
      id: item.id,
      name: productNames.get(item.product_id) ?? "Sản phẩm",
      soldQuantity: Number(item.qty),
      returnedQuantity: returnedByItem.get(item.id) ?? 0,
      unitPrice: Number(item.unit_price),
    }));
    return orderItems.some((item) => item.returnedQuantity < item.soldQuantity)
      ? [{
          id: order.id,
          code: order.code,
          createdAt: order.created_at,
          total: Number(order.total),
          paymentMethod: order.payment_method as ReturnableOrder["paymentMethod"],
          items: orderItems,
        }]
      : [];
  });

  return (
    <>
      <PosScreen customers={customers ?? []} />
      <SalesReturnPanel orders={returnableOrders} />
    </>
  );
}
