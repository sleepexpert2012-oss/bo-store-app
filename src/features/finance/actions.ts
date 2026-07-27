"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertRole } from "@/features/auth/authorization";
import { requireProfile } from "@/features/auth/session";
import { createClient } from "@/lib/supabase/server";

const voucherSchema = z.object({
  requestId: z.string().uuid(),
  type: z.enum(["thu", "chi"]),
  account: z.enum(["cash", "bank"]),
  financeCategoryId: z.string().uuid(),
  amount: z.number().int().positive(),
  documentDate: z.iso.date(),
  note: z.string().trim().max(500),
});

export async function createCashVoucher(input: unknown) {
  const profile = await requireProfile();
  assertRole(profile.role, ["admin"]);
  const parsed = voucherSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Thông tin phiếu thu/chi chưa hợp lệ." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_cash_voucher", {
    p_request_id: parsed.data.requestId,
    p_type: parsed.data.type,
    p_account: parsed.data.account,
    p_finance_category_id: parsed.data.financeCategoryId,
    p_amount: parsed.data.amount,
    p_document_date: parsed.data.documentDate,
    p_note: parsed.data.note,
  });
  if (error) return { ok: false, message: error.message };

  revalidatePath("/tai-chinh");
  revalidatePath("/tong-quan");
  revalidatePath("/phan-tich-pnl");
  return {
    ok: true,
    message: data?.already_created
      ? "Phiếu này đã được ghi trước đó; hệ thống không ghi tiền lần hai."
      : `Đã lưu phiếu ${data?.category_code ?? ""} trị giá ${Number(data?.amount ?? parsed.data.amount).toLocaleString("vi-VN")} ₫.`,
  };
}
