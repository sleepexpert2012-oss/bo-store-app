"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertRole } from "@/features/auth/authorization";
import { requireProfile } from "@/features/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const checkoutSchema = z.object({
  customerId: z.string().uuid().nullable(),
  paymentMethod: z.enum(["cash", "transfer", "qr", "debt"]),
  paymentConfirmed: z.boolean(),
  discount: z.number().int().nonnegative(),
  lines: z.array(z.object({
    sku: z.string().min(1),
    quantity: z.number().int().positive(),
  })).min(1),
});

const returnSchema = z.object({
  requestId: z.string().uuid(),
  salesOrderId: z.string().uuid(),
  refundMethod: z.enum(["cash", "transfer", "qr", "debt"]),
  reason: z.string().trim().min(3).max(300),
  lines: z.array(z.object({
    salesOrderItemId: z.string().uuid(),
    quantity: z.number().int().positive(),
  })).min(1),
});

export type CheckoutResult = {
  ok: boolean;
  message: string;
  code?: string;
};

export async function checkoutPos(input: unknown): Promise<CheckoutResult> {
  const profile = await requireProfile();
  assertRole(profile.role, ["admin", "cashier"]);

  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Thông tin thanh toán chưa hợp lệ." };

  const { paymentMethod, customerId, paymentConfirmed, discount, lines } = parsed.data;
  if ((paymentMethod === "transfer" || paymentMethod === "qr") && !paymentConfirmed) {
    return { ok: false, message: "Cần xác nhận tiền đã vào tài khoản trước khi trừ nguyên vật liệu." };
  }
  if (paymentMethod === "debt" && !customerId) {
    return { ok: false, message: "Bán công nợ bắt buộc chọn khách hàng." };
  }

  const admin = createAdminClient();
  const { data: products, error: productError } = await admin
    .from("products")
    .select("id, sku, sale_price")
    .in("sku", lines.map((line) => line.sku))
    .eq("is_active", true);

  if (productError || products.length !== lines.length) {
    return { ok: false, message: "Có sản phẩm không tồn tại hoặc đã ngừng bán." };
  }

  const productBySku = new Map(products.map((product) => [product.sku, product]));
  const subtotal = lines.reduce((sum, line) => {
    const product = productBySku.get(line.sku);
    return sum + (product?.sale_price ?? 0) * line.quantity;
  }, 0);
  if (discount > subtotal) return { ok: false, message: "Giảm giá không được vượt tạm tính." };

  const total = subtotal - discount;
  const code = `POS-${formatDateCompact(new Date())}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("checkout_pos_order", {
    p_code: code,
    p_customer_id: customerId,
    p_payment_method: paymentMethod,
    p_discount: discount,
    p_paid_amount: paymentMethod === "debt" ? 0 : total,
    p_lines: lines.map((line) => ({
      product_id: productBySku.get(line.sku)?.id,
      qty: line.quantity,
    })),
  });

  if (error) return { ok: false, message: mapCheckoutError(error.message) };

  revalidatePath("/ban-hang");
  revalidatePath("/ton-kho");
  revalidatePath("/tong-quan");
  revalidatePath("/tai-chinh");
  revalidatePath("/phan-tich-pnl");

  return {
    ok: true,
    code: data?.code ?? code,
    message: `Đã hoàn tất ${data?.code ?? code}, trừ FEFO và ghi nhận giá vốn ${Number(data?.cogs ?? 0).toLocaleString("vi-VN")} ₫.`,
  };
}

export async function returnSalesOrder(input: unknown): Promise<CheckoutResult> {
  const profile = await requireProfile();
  assertRole(profile.role, ["admin", "cashier"]);

  const parsed = returnSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Hãy chọn số lượng cần trả và nhập lý do ít nhất 3 ký tự." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("return_sales_order", {
    p_request_id: parsed.data.requestId,
    p_sales_order_id: parsed.data.salesOrderId,
    p_refund_method: parsed.data.refundMethod,
    p_reason: parsed.data.reason,
    p_lines: parsed.data.lines.map((line) => ({
      sales_order_item_id: line.salesOrderItemId,
      qty: line.quantity,
    })),
  });

  if (error) return { ok: false, message: error.message || "Không thể hoàn trả đơn." };

  revalidatePath("/ban-hang");
  revalidatePath("/doi-tac");
  revalidatePath("/tai-chinh");
  revalidatePath("/tong-quan");
  revalidatePath("/phan-tich-pnl");

  return {
    ok: true,
    message: data?.already_returned
      ? "Yêu cầu này đã được xử lý trước đó; hệ thống không hoàn tiền lần hai."
      : `Đã ghi nhận trả hàng và hoàn ${Number(data?.refund_amount ?? 0).toLocaleString("vi-VN")} ₫. Nguyên liệu của ly pha chế không nhập lại kho.`,
  };
}

function formatDateCompact(date: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "2-digit",
    month: "2-digit",
    day: "2-digit",
  }).format(date).replaceAll("-", "");
}

function mapCheckoutError(message: string) {
  if (message.includes("Không đủ tồn")) return message;
  if (message.includes("BOM")) return message;
  if (message.includes("quyền")) return "Bạn không có quyền thanh toán POS.";
  if (message.includes("duplicate key")) return "Mã thanh toán đã tồn tại; hệ thống không trừ kho lần hai.";
  return message || "Không thể hoàn tất đơn. Vui lòng thử lại.";
}
