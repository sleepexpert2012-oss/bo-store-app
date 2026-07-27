"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireProfile } from "@/features/auth/session";
import { hasSupabaseEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { assertRole } from "@/features/auth/authorization";

export type DemoCleanupState = {
  status: "idle" | "success" | "error";
  message: string;
};

const confirmationSchema = z.object({
  confirmation: z.literal("XOA DU LIEU DEMO"),
});

export async function cleanupDemoData(
  _previousState: DemoCleanupState,
  formData: FormData,
): Promise<DemoCleanupState> {
  const profile = await requireProfile();

  try {
    assertRole(profile.role, ["admin"]);
  } catch {
    return { status: "error", message: "Chỉ quản trị viên được phép xóa dữ liệu demo." };
  }

  if (!hasSupabaseEnv()) {
    return { status: "error", message: "Chưa kết nối Supabase nên chưa có dữ liệu thật để xóa." };
  }

  const parsed = confirmationSchema.safeParse({
    confirmation: formData.get("confirmation"),
  });

  if (!parsed.success) {
    return { status: "error", message: "Cụm từ xác nhận chưa chính xác." };
  }

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("cleanup_demo_data");

  if (error) {
    return {
      status: "error",
      message: "Không thể xóa vì dữ liệu khác đang tham chiếu tới bản ghi demo. Không có dữ liệu nào bị xóa.",
    };
  }

  const result = data as { products?: number; materials?: number; boms?: number } | null;
  revalidatePath("/quan-tri");

  return {
    status: "success",
    message: `Đã xóa ${result?.products ?? 0} sản phẩm, ${result?.materials ?? 0} nguyên vật liệu và ${result?.boms ?? 0} BOM demo.`,
  };
}
