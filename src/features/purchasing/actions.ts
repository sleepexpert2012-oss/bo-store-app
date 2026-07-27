"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertRole } from "@/features/auth/authorization";
import { requireProfile } from "@/features/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const createOrderSchema = z.object({
  supplierId: z.string().uuid(),
  expectedDate: z.iso.date(),
  lines: z.array(z.object({
    materialId: z.string().uuid(),
    quantity: z.number().positive(),
    unitPrice: z.number().int().nonnegative(),
  })).min(1),
});

export type PurchasingActionResult = {
  ok: boolean;
  message: string;
};

export async function createPurchaseOrder(input: unknown): Promise<PurchasingActionResult> {
  const profile = await requireProfile();
  assertRole(profile.role, ["admin", "warehouse"]);

  const parsed = createOrderSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Dữ liệu đơn mua chưa hợp lệ. Hãy kiểm tra nhà cung cấp, số lượng và đơn giá." };
  }

  const code = `PO-${formatDateCompact(new Date())}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  const supabase = await createClient();
  const { error } = await supabase.rpc("create_purchase_order", {
    p_code: code,
    p_supplier_id: parsed.data.supplierId,
    p_expected_date: parsed.data.expectedDate,
    p_note: null,
    p_lines: parsed.data.lines.map((line) => ({
      material_id: line.materialId,
      qty: line.quantity,
      unit_cost: line.unitPrice,
    })),
  });

  if (error) return { ok: false, message: mapPurchasingError(error.message) };

  revalidatePath("/mua-hang");
  return { ok: true, message: `Đã tạo ${code} trên Supabase.` };
}

export async function receivePurchaseOrder(orderId: string): Promise<PurchasingActionResult> {
  const profile = await requireProfile();
  assertRole(profile.role, ["admin", "warehouse"]);

  const id = z.string().uuid().safeParse(orderId);
  if (!id.success) return { ok: false, message: "Mã định danh đơn mua không hợp lệ." };

  const admin = createAdminClient();
  const { data: order, error: orderError } = await admin
    .from("purchase_orders")
    .select("id, code, status, purchase_order_items(id, qty, material_id, materials(sku, requires_expiry, tracks_ripeness))")
    .eq("id", id.data)
    .single();

  if (orderError || !order) return { ok: false, message: "Không tìm thấy đơn mua cần nhận." };
  if (order.status === "received") return { ok: true, message: `${order.code} đã được nhận trước đó; không tạo dữ liệu trùng.` };

  const receivedDate = formatIsoDate(new Date());
  const expiryDate = formatIsoDate(addDays(new Date(), 7));
  const batchSuffix = crypto.randomUUID().slice(0, 6).toUpperCase();
  const lines = order.purchase_order_items.map((item) => {
    const material = item.materials?.[0];
    return {
      purchase_order_item_id: item.id,
      accepted_qty: Number(item.qty),
      rejected_qty: 0,
      batch_code: `${material?.sku ?? "LO"}-${formatDateCompact(new Date())}-${batchSuffix}`,
      expiry_date: material?.requires_expiry ? expiryDate : null,
      ripeness: material?.tracks_ripeness ? "chin" : null,
    };
  });

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("receive_purchase_order", {
    p_purchase_order_id: id.data,
    p_received_date: receivedDate,
    p_payment_method: "debt",
    p_paid_amount: 0,
    p_due_date: formatIsoDate(addDays(new Date(), 7)),
    p_lines: lines,
  });

  if (error) return { ok: false, message: mapPurchasingError(error.message) };

  revalidatePath("/mua-hang");
  revalidatePath("/ton-kho");
  revalidatePath("/doi-tac");
  return {
    ok: true,
    message: data?.already_received
      ? `${order.code} đã được nhận trước đó; không tạo dữ liệu trùng.`
      : `Đã nhận ${order.code}: tạo lô, nhập kho và công nợ nhà cung cấp.`,
  };
}

function formatIsoDate(date: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function formatDateCompact(date: Date) {
  return formatIsoDate(date).replaceAll("-", "").slice(2);
}

function addDays(date: Date, days: number) {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

function mapPurchasingError(message: string) {
  if (message.includes("duplicate key")) return "Mã đơn hoặc mã lô đã tồn tại. Hãy thử lại.";
  if (message.includes("quyền")) return "Bạn không có quyền thực hiện thao tác mua hàng này.";
  return message || "Không thể xử lý đơn mua. Vui lòng thử lại.";
}
