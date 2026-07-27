import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { AppRole } from "@/features/auth/authorization";

export type AppProfile = {
  id: string;
  fullName: string;
  role: AppRole;
  isDemo: boolean;
};

export const getCurrentProfile = cache(async (): Promise<AppProfile | null> => {
  if (!hasSupabaseEnv()) {
    return {
      id: "demo-admin",
      fullName: "Chủ cửa hàng",
      role: "admin",
      isDemo: true,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, role, is_active")
    .eq("id", data.user.id)
    .eq("is_active", true)
    .single();

  if (!profile) return null;

  return {
    id: profile.id,
    fullName: profile.full_name,
    role: profile.role,
    isDemo: false,
  };
});

export async function requireProfile() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/dang-nhap");
  return profile;
}
