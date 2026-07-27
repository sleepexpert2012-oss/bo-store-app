"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertRole } from "@/features/auth/authorization";
import { requireProfile } from "@/features/auth/session";
import { createClient } from "@/lib/supabase/server";

export async function settleDebt(input: unknown) {
  const profile = await requireProfile();
  assertRole(profile.role, ["admin", "cashier"]);
  const parsed = z.object({
    requestId: z.string().uuid(),
    debtId: z.string().uuid(),
    amount: z.number().int().positive(),
    paymentMethod: z.enum(["cash", "transfer", "qr"]),
  }).safeParse(input);
  if (!parsed.success) return { ok: false, message: "Thông tin thanh toán công nợ chưa hợp lệ." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("pay_debt", {
    p_request_id: parsed.data.requestId,
    p_debt_id: parsed.data.debtId,
    p_amount: parsed.data.amount,
    p_payment_method: parsed.data.paymentMethod,
  });
  if (error) return { ok: false, message: error.message };

  revalidatePath("/doi-tac");
  revalidatePath("/tai-chinh");
  revalidatePath("/phan-tich-pnl");
  return {
    ok: true,
    message: data?.already_paid
      ? "Giao dịch này đã được xử lý trước đó; không ghi tiền lần hai."
      : `Đã thanh toán ${Number(data?.amount ?? parsed.data.amount).toLocaleString("vi-VN")} ₫. Còn lại ${Number(data?.remaining_amount ?? 0).toLocaleString("vi-VN")} ₫.`,
  };
}
