"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertRole } from "@/features/auth/authorization";
import { requireProfile } from "@/features/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const wastageSchema = z.object({
  requestId: z.string().uuid(),
  batchId: z.string().uuid(),
  quantity: z.number().positive(),
  reason: z.enum(["expired", "quality", "preparation", "breakage"]),
  note: z.string().max(500),
});

export type InventoryActionResult = {
  ok: boolean;
  message: string;
};

export async function recordMaterialWastage(input: unknown): Promise<InventoryActionResult> {
  const profile = await requireProfile();
  assertRole(profile.role, ["admin", "warehouse"]);
  const parsed = wastageSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Thông tin hao hụt chưa hợp lệ." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("record_material_wastage", {
    p_request_id: parsed.data.requestId,
    p_material_batch_id: parsed.data.batchId,
    p_qty: parsed.data.quantity,
    p_reason: parsed.data.reason,
    p_note: parsed.data.note,
  });

  if (error) return { ok: false, message: error.message };
  revalidateInventory();
  return {
    ok: true,
    message: data?.already_recorded
      ? "Phiếu hao hụt này đã được ghi trước đó; hệ thống không trừ kho lần hai."
      : `Đã ghi hao hụt ${Number(data?.qty ?? parsed.data.quantity).toLocaleString("vi-VN")} và cập nhật ledger.`,
  };
}

export async function closeQuickStocktake(input: unknown): Promise<InventoryActionResult> {
  const profile = await requireProfile();
  assertRole(profile.role, ["admin", "warehouse"]);
  const parsed = z.object({
    batchId: z.string().uuid(),
    countedQuantity: z.number().nonnegative(),
    note: z.string().max(500),
  }).safeParse(input);
  if (!parsed.success) return { ok: false, message: "Kết quả kiểm kê chưa hợp lệ." };

  const admin = createAdminClient();
  const { data: batches, error: batchError } = await admin
    .from("material_batches")
    .select("id, qty_remaining")
    .gt("qty_remaining", 0);
  if (batchError || batches.length === 0) return { ok: false, message: "Không có lô tồn để kiểm kê." };
  if (!batches.some((batch) => batch.id === parsed.data.batchId)) {
    return { ok: false, message: "Lô được chọn không còn tồn khả dụng." };
  }

  const now = new Date();
  const period = `${new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
  }).format(now)}-01`;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("close_material_stocktake", {
    p_period: period,
    p_note: parsed.data.note,
    p_lines: batches.map((batch) => ({
      material_batch_id: batch.id,
      counted_qty: batch.id === parsed.data.batchId
        ? parsed.data.countedQuantity
        : Number(batch.qty_remaining),
    })),
  });

  if (error) return { ok: false, message: error.message };
  revalidateInventory();
  return {
    ok: true,
    message: data?.already_closed
      ? "Kỳ kiểm kê tháng này đã đóng; hệ thống không tạo điều chỉnh lần hai."
      : `Đã đóng kiểm kê và tạo ${Number(data?.adjustment_count ?? 0)} movement điều chỉnh.`,
  };
}

function revalidateInventory() {
  revalidatePath("/ton-kho");
  revalidatePath("/tong-quan");
  revalidatePath("/phan-tich-pnl");
}
